from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.database import get_db
from app.core.constants.roles import Role
from app.core.dependencies.access import require_roles
from app.core.dependencies.auth import get_current_user
from app.core.utils.export import (
    generate_document_docx_bytes,
    generate_document_pdf_bytes,
)
from app.core.utils.response import send_success
from app.modules.setting import schemas, service

router = APIRouter(prefix="/api/v1/settings", tags=["Settings"])


@router.get("")
async def get_settings(
    shop: str | None = Query(None),
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if user.get("role") == Role.SUPER_ADMIN.value:
        target_shop = shop or None
    else:
        target_shop = str(user.get("shop") or "") or None
    setting = await service.get_settings(db, shop_id=target_shop)
    return send_success("Settings retrieved successfully", service.serialize_setting(setting))


@router.put("")
async def update_settings(
    payload: schemas.SettingUpdate,
    shop: str | None = Query(None),
    user: dict = Depends(require_roles(Role.SUPER_ADMIN, Role.SHOP_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    if user.get("role") == Role.SHOP_ADMIN.value:
        user_shop = str(user.get("shop") or "")
        if not user_shop:
            raise HTTPException(status_code=403, detail="Shop admin must be assigned to a shop")
        target_shop = user_shop
    else:
        target_shop = payload.shop or shop or None

    data = payload.model_dump(exclude_unset=True)
    data.pop("shop", None)
    setting = await service.update_settings(db, data, shop_id=target_shop)
    return send_success("Settings updated successfully", service.serialize_setting(setting))


def _sample_preview_doc() -> dict:
    return {
        "code": "PREVIEW-001",
        "status": "PAID",
        "paymentMethod": "CASH",
        "branch": {"name": "Main Campus", "code": "MC"},
        "department": {"name": "Computer Science", "code": "CSE"},
        "shop": {"name": "Central Xerox Store"},
        "createdBy": {"email": "operator@srmist.edu.in"},
        "items": [
            {"name": "A4 B/W Xerox", "type": "Service", "quantity": 10, "price": 2.0, "total": 20.0},
            {"name": "Spiral Binding", "type": "Service", "quantity": 1, "price": 30.0, "total": 30.0},
        ],
        "subtotal": 50.0,
        "discount": 0.0,
        "tax": 0.0,
        "total": 50.0,
    }


@router.post("/preview-pdf")
async def preview_pdf(
    payload: schemas.SettingUpdate,
    _user: dict = Depends(require_roles(Role.SUPER_ADMIN, Role.SHOP_ADMIN, Role.STAFF)),
):
    pdf_bytes = await run_in_threadpool(
        generate_document_pdf_bytes, _sample_preview_doc(), payload.model_dump(exclude_unset=True)
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": "inline; filename=preview.pdf"},
    )


@router.post("/preview-docx")
async def preview_docx(
    payload: schemas.SettingUpdate,
    _user: dict = Depends(require_roles(Role.SUPER_ADMIN, Role.SHOP_ADMIN, Role.STAFF)),
):
    docx_bytes = await run_in_threadpool(
        generate_document_docx_bytes, _sample_preview_doc(), payload.model_dump(exclude_unset=True)
    )
    return Response(
        content=docx_bytes,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": "attachment; filename=preview.docx"},
    )
