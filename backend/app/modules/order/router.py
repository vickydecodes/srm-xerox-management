import base64
import re
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import Response
from pydantic import ValidationError
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.datastructures import UploadFile

from app.config.database import get_db
from app.config.storage import validate_upload_file
from app.core.constants.roles import Role
from app.core.dependencies.access import require_roles
from app.core.dependencies.auth import get_current_user
from app.core.utils.export import (
    generate_document_docx_bytes,
    generate_document_pdf_bytes,
)
from app.core.utils.response import send_created, send_paginated, send_success
from app.modules.order import service
from app.modules.setting import service as setting_service
from app.modules.order.models import EventOrder, Order, XeroxOrder
from app.modules.order.schemas import (
    ApproveActionSchema,
    CreateEventOrderSchema,
    CreateOrderSchema,
    UpdateOrderSchema,
    VerifyProofSchema,
)

MAX_FORM_PART_SIZE = 50 * 1024 * 1024  # 50MB text field limit (base64 proofs/items)


def _format_validation_error(exc: ValidationError) -> str:
    parts = []
    for err in exc.errors():
        loc = ".".join(str(x) for x in err.get("loc", []))
        msg = err.get("msg", "Invalid value")
        parts.append(f"{loc}: {msg}" if loc else msg)
    return "; ".join(parts) or "Validation failed"


async def _parse_order_request(
    request: Request,
    schema_cls: type[CreateOrderSchema] | type[UpdateOrderSchema],
    user_role: str,
) -> dict[str, Any]:
    content_type = (request.headers.get("content-type") or "").lower()
    if "multipart/form-data" in content_type:
        form = await request.form(max_part_size=MAX_FORM_PART_SIZE)
        raw_data: dict[str, Any] = {}
        proof_files: list[tuple[str, UploadFile]] = []
        item_files: list[tuple[str, UploadFile]] = []

        for key, value in form.multi_items():
            if isinstance(value, UploadFile):
                if key.startswith("item_attachment_"):
                    item_files.append((key, value))
                else:
                    proof_files.append((key, value))
            else:
                raw_data[key] = value

        try:
            validated = schema_cls(**raw_data)
        except ValidationError as exc:
            raise HTTPException(status_code=400, detail=_format_validation_error(exc))

        data = validated.model_dump(exclude_unset=True)

        if proof_files:
            if user_role not in ("department_admin", "super_admin"):
                raise HTTPException(status_code=403, detail="Only department admin can upload proof documents")
            existing_proofs = list(data.get("proofs") or [])
            for _, f in proof_files:
                content = await validate_upload_file(f)
                b64 = base64.b64encode(content).decode("ascii")
                existing_proofs.append(
                    {
                        "proof": f"data:{f.content_type};base64,{b64}",
                        "filename": f.filename,
                        "mimetype": f.content_type,
                        "verified": False,
                    }
                )
            data["proofs"] = existing_proofs

        if item_files and isinstance(data.get("items"), list):
            items = list(data["items"])
            for fieldname, f in item_files:
                m = re.match(r"^item_attachment_(\d+)$", fieldname)
                if m:
                    idx = int(m.group(1))
                    if 0 <= idx < len(items):
                        content = await validate_upload_file(f)
                        b64 = base64.b64encode(content).decode("ascii")
                        items[idx]["attachment"] = {
                            "fileData": f"data:{f.content_type};base64,{b64}",
                            "filename": f.filename,
                            "mimetype": f.content_type,
                        }
            data["items"] = items

        return data

    body = await request.json()
    try:
        validated = schema_cls(**body)
    except ValidationError as exc:
        raise HTTPException(status_code=400, detail=_format_validation_error(exc))
    return validated.model_dump(exclude_unset=True)


def _extract_ref_id(val: Any) -> str:
    if isinstance(val, dict):
        return str(val.get("_id") or val.get("id") or "")
    return str(val or "")


def _ensure_order_access(user: dict[str, Any], order: dict[str, Any], model_cls: Any) -> None:
    role = user.get("role")
    if role == Role.DEPARTMENT_ADMIN.value:
        if str(user.get("department") or "") != _extract_ref_id(order.get("department")):
            raise HTTPException(status_code=403, detail="Access denied to this department's order")
    elif role == Role.BRANCH_ADMIN.value:
        if model_cls is XeroxOrder or order.get("orderType") == "XEROX_ORDER":
            raise HTTPException(status_code=403, detail="Branch admin can only access event orders")
        if str(user.get("branch") or "") != _extract_ref_id(order.get("branch")):
            raise HTTPException(status_code=403, detail="Access denied to this branch's order")
    elif role == Role.MANAGER.value:
        if model_cls is EventOrder or order.get("orderType") == "WORK_ORDER":
            raise HTTPException(status_code=403, detail="Manager can only access xerox orders")
        if str(user.get("branch") or "") != _extract_ref_id(order.get("branch")):
            raise HTTPException(status_code=403, detail="Access denied to this branch's order")
    elif role == Role.SHOP_ADMIN.value:
        user_shop = str(user.get("shop") or "")
        order_shop = _extract_ref_id(order.get("shop"))
        if not user_shop or (order_shop and order_shop != user_shop):
            raise HTTPException(status_code=403, detail="Access denied to this shop's order")
    elif role == Role.STAFF.value:
        raise HTTPException(status_code=403, detail="Staff cannot access orders")


_ORDER_ALLOWED_ROLES = (
    Role.SUPER_ADMIN,
    Role.BRANCH_ADMIN,
    Role.MANAGER,
    Role.DEPARTMENT_ADMIN,
    Role.SHOP_ADMIN,
)


def build_order_router(
    model_cls: service.OrderModelType,
    prefix: str,
    tag: str,
) -> APIRouter:
    router = APIRouter(
        prefix=prefix,
        tags=[tag],
        dependencies=[Depends(require_roles(*_ORDER_ALLOWED_ROLES))],
    )

    @router.post("")
    async def create_order(
        request: Request,
        current_user: dict[str, Any] = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ):
        create_schema = CreateEventOrderSchema if model_cls is EventOrder else CreateOrderSchema
        data = await _parse_order_request(request, create_schema, current_user["role"])
        order = await service.create_order(db, data, current_user["id"], model_cls=model_cls)
        return send_created("Order", order)

    @router.get("")
    async def get_all_orders(
        page: int = Query(1, ge=1),
        limit: int = Query(10, ge=1, le=100),
        full: bool = Query(False),
        search: str | None = Query(None),
        sortBy: str = Query("createdAt"),
        order: str | None = Query(None),
        sortOrder: str = Query("desc"),
        orderType: str | None = Query(None),
        department: str | None = Query(None),
        branch: str | None = Query(None),
        shop: str | None = Query(None),
        createdBy: str | None = Query(None),
        status: str | None = Query(None),
        deleted: bool = Query(False),
        current_user: dict[str, Any] = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ):
        role = current_user["role"]
        effective_shop = shop if role == Role.SUPER_ADMIN.value else None
        effective_dept = department
        effective_branch = branch
        effective_order_type = orderType
        effective_created_by = createdBy
        effective_deleted = deleted if role == Role.SUPER_ADMIN.value else False

        effective_shop_or_unassigned = None
        if role == "shop_admin":
            effective_shop = None
            effective_shop_or_unassigned = current_user.get("shop") or "__none__"
        if role in ("branch_admin", "manager"):
            effective_branch = current_user.get("branch") or "__none__"
        if role == "manager":
            if model_cls is EventOrder:
                raise HTTPException(status_code=403, detail="Manager can only access xerox orders")
            if model_cls is Order:
                effective_order_type = "XEROX_ORDER"
        if role == "branch_admin":
            if model_cls is XeroxOrder:
                raise HTTPException(status_code=403, detail="Branch admin can only access event orders")
            if model_cls is Order:
                effective_order_type = "WORK_ORDER"
        if role == "department_admin":
            effective_dept = current_user.get("department") or "__none__"
            effective_branch = current_user.get("branch") or "__none__"
        if role == "staff":
            effective_created_by = str(current_user.get("id") or "__none__")
            if current_user.get("branch"):
                effective_branch = str(current_user["branch"])

        result = await service.get_all_orders(
            db,
            model_cls=model_cls,
            page=page,
            limit=limit,
            full=full,
            search=search,
            sort_by=sortBy,
            sort_order=order or sortOrder,
            order_type=effective_order_type,
            department=effective_dept,
            branch=effective_branch,
            shop=effective_shop,
            shop_or_unassigned=effective_shop_or_unassigned,
            created_by=effective_created_by,
            status=status,
            deleted=effective_deleted,
        )
        return send_paginated(
            "order",
            result["data"],
            result["total"],
            result["page"],
            result["limit"],
        )

    @router.get("/{order_id}/pdf")
    async def download_order_pdf(
        order_id: str,
        current_user: dict[str, Any] = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ):
        order = await service.get_order_by_id(db, order_id, model_cls=model_cls)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found")
        _ensure_order_access(current_user, order, model_cls)
        shop_id = _extract_ref_id(order.get("shop")) or None
        settings_obj = await setting_service.get_settings(db, shop_id=shop_id)
        settings = setting_service.serialize_setting(settings_obj)
        items = order.get("items") or []
        subtotal = sum(
            float(i.get("total") if i.get("total") is not None else float(i.get("quantity") or 0) * float(i.get("price") or 0))
            for i in items
        )
        file_prefix = "event-order" if model_cls is EventOrder else ("xerox-order" if model_cls is XeroxOrder else "order")
        mapped = {
            **order,
            "code": order.get("code") or order.get("_id") or "-",
            "shop": order.get("shop") if shop_id else {"name": "NOT ASSIGNED"},
            "createdBy": order.get("createdBy") or {"email": "Not assigned"},
            "subtotal": subtotal,
            "discount": 0.0,
            "tax": 0.0,
            "total": subtotal,
            "paymentMethod": "ORDER",
            "status": str(order.get("status") or "DRAFT").upper(),
        }
        pdf_bytes = await run_in_threadpool(generate_document_pdf_bytes, mapped, settings)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": f'inline; filename="{file_prefix}-{order_id}.pdf"'},
        )

    @router.get("/{order_id}/docx")
    async def download_order_docx(
        order_id: str,
        current_user: dict[str, Any] = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ):
        order = await service.get_order_by_id(db, order_id, model_cls=model_cls)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found")
        _ensure_order_access(current_user, order, model_cls)
        shop_id = _extract_ref_id(order.get("shop")) or None
        settings_obj = await setting_service.get_settings(db, shop_id=shop_id)
        settings = setting_service.serialize_setting(settings_obj)
        items = order.get("items") or []
        subtotal = sum(
            float(i.get("total") if i.get("total") is not None else float(i.get("quantity") or 0) * float(i.get("price") or 0))
            for i in items
        )
        file_prefix = "event-order" if model_cls is EventOrder else ("xerox-order" if model_cls is XeroxOrder else "order")
        mapped = {
            **order,
            "code": order.get("code") or order.get("_id") or "-",
            "shop": order.get("shop") if shop_id else {"name": "NOT ASSIGNED"},
            "createdBy": order.get("createdBy") or {"email": "Not assigned"},
            "subtotal": subtotal,
            "discount": 0.0,
            "tax": 0.0,
            "total": subtotal,
            "paymentMethod": "ORDER",
            "status": str(order.get("status") or "DRAFT").upper(),
        }
        docx_bytes = await run_in_threadpool(generate_document_docx_bytes, mapped, settings)
        return Response(
            content=docx_bytes,
            media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            headers={"Content-Disposition": f'attachment; filename="{file_prefix}-{order_id}.docx"'},
        )

    @router.get("/{order_id}")
    async def get_order_by_id(
        order_id: str,
        current_user: dict[str, Any] = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ):
        order = await service.get_order_by_id(db, order_id, model_cls=model_cls)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found")
        _ensure_order_access(current_user, order, model_cls)
        return send_success("Order fetched successfully", order)

    @router.put("/{order_id}")
    async def update_order(
        order_id: str,
        request: Request,
        current_user: dict[str, Any] = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ):
        existing = await service.get_order_by_id(db, order_id, model_cls=model_cls)
        if not existing:
            raise HTTPException(status_code=404, detail="Order not found")
        _ensure_order_access(current_user, existing, model_cls)
        data = await _parse_order_request(request, UpdateOrderSchema, current_user["role"])
        order = await service.update_order(db, order_id, data, model_cls=model_cls)
        return send_success("Order updated successfully", order)

    @router.delete("/{order_id}")
    async def delete_order(
        order_id: str,
        current_user: dict[str, Any] = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ):
        existing = await service.get_order_by_id(db, order_id, model_cls=model_cls)
        if not existing:
            raise HTTPException(status_code=404, detail="Order not found")
        _ensure_order_access(current_user, existing, model_cls)
        order = await service.remove_order(db, order_id, model_cls=model_cls)
        return send_success("Order deleted successfully", order)

    @router.put("/{order_id}/retrieve")
    async def retrieve_order(
        order_id: str,
        current_user: dict[str, Any] = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ):
        existing = await service.get_order_by_id(db, order_id, model_cls=model_cls)
        if not existing:
            raise HTTPException(status_code=404, detail="Order not found")
        _ensure_order_access(current_user, existing, model_cls)
        order = await service.retrieve_order(db, order_id, model_cls=model_cls)
        return send_success("Order retrieved successfully", order)

    @router.delete("/{order_id}/erase")
    async def erase_order(
        order_id: str,
        current_user: dict[str, Any] = Depends(require_roles(Role.SUPER_ADMIN)),
        db: AsyncSession = Depends(get_db),
    ):
        order = await service.erase_order(db, order_id, model_cls=model_cls)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found")
        return send_success("Order permanently deleted", order)

    @router.patch("/{order_id}/submit")
    async def submit_order(
        order_id: str,
        current_user: dict[str, Any] = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ):
        existing = await service.get_order_by_id(db, order_id, model_cls=model_cls)
        if not existing:
            raise HTTPException(status_code=404, detail="Order not found")
        _ensure_order_access(current_user, existing, model_cls)
        order = await service.submit_order(db, order_id, current_user["id"], model_cls=model_cls)
        return send_success("Order updated successfully", order)

    if model_cls is EventOrder:
        branch_approve_roles = (Role.BRANCH_ADMIN,)
    elif model_cls is XeroxOrder:
        branch_approve_roles = (Role.MANAGER,)
    else:
        branch_approve_roles = (Role.BRANCH_ADMIN, Role.MANAGER)

    @router.patch("/{order_id}/branch-approve")
    async def branch_approve_order(
        order_id: str,
        payload: ApproveActionSchema,
        current_user: dict[str, Any] = Depends(require_roles(*branch_approve_roles)),
        db: AsyncSession = Depends(get_db),
    ):
        existing = await service.get_order_by_id(db, order_id, model_cls=model_cls)
        if not existing:
            raise HTTPException(status_code=404, detail="Order not found")
        caller_branch = str(current_user.get("branch") or "")
        order_branch = existing.get("branch")
        if isinstance(order_branch, dict):
            order_branch = order_branch.get("_id") or order_branch.get("id")
        if not caller_branch or str(order_branch or "") != caller_branch:
            raise HTTPException(
                status_code=403,
                detail="You can only approve orders from your own branch",
            )
        if model_cls is Order:
            otype = existing.get("orderType")
            if otype == "XEROX_ORDER" and current_user.get("role") != Role.MANAGER.value:
                raise HTTPException(status_code=403, detail="Only manager can branch-approve xerox orders")
            if otype == "WORK_ORDER" and current_user.get("role") != Role.BRANCH_ADMIN.value:
                raise HTTPException(status_code=403, detail="Only branch admin can branch-approve event/work orders")
        order = await service.branch_approve_order(
            db, order_id, current_user["id"], payload.model_dump(), model_cls=model_cls
        )
        return send_success("Order updated successfully", order)

    @router.patch("/{order_id}/super-admin-approve")
    async def super_admin_approve_order(
        order_id: str,
        payload: ApproveActionSchema,
        current_user: dict[str, Any] = Depends(require_roles(Role.SUPER_ADMIN)),
        db: AsyncSession = Depends(get_db),
    ):
        order = await service.super_admin_approve_order(
            db, order_id, current_user["id"], payload.model_dump(), model_cls=model_cls
        )
        if not order:
            raise HTTPException(status_code=404, detail="Order not found")
        return send_success("Order updated successfully", order)

    @router.patch("/{order_id}/in-progress")
    async def mark_order_in_progress(
        order_id: str,
        current_user: dict[str, Any] = Depends(require_roles(Role.SHOP_ADMIN)),
        db: AsyncSession = Depends(get_db),
    ):
        existing = await service.get_order_by_id(db, order_id, model_cls=model_cls)
        if not existing:
            raise HTTPException(status_code=404, detail="Order not found")
        _ensure_order_access(current_user, existing, model_cls)
        order = await service.mark_order_in_progress(
            db,
            order_id,
            model_cls=model_cls,
            shop_id=str(current_user.get("shop") or "") or None,
        )
        return send_success("Order updated successfully", order)

    @router.patch("/{order_id}/ready-for-pickup")
    async def mark_order_ready_for_pickup(
        order_id: str,
        current_user: dict[str, Any] = Depends(require_roles(Role.SHOP_ADMIN)),
        db: AsyncSession = Depends(get_db),
    ):
        existing = await service.get_order_by_id(db, order_id, model_cls=model_cls)
        if not existing:
            raise HTTPException(status_code=404, detail="Order not found")
        _ensure_order_access(current_user, existing, model_cls)
        order = await service.mark_order_ready_for_pickup(db, order_id, model_cls=model_cls)
        return send_success("Order updated successfully", order)

    @router.patch("/{order_id}/delivered")
    async def mark_order_delivered(
        order_id: str,
        current_user: dict[str, Any] = Depends(require_roles(Role.SHOP_ADMIN)),
        db: AsyncSession = Depends(get_db),
    ):
        existing = await service.get_order_by_id(db, order_id, model_cls=model_cls)
        if not existing:
            raise HTTPException(status_code=404, detail="Order not found")
        _ensure_order_access(current_user, existing, model_cls)
        order = await service.mark_order_delivered(db, order_id, model_cls=model_cls)
        return send_success("Order updated successfully", order)

    @router.post("/{order_id}/proofs")
    async def upload_order_proofs(
        order_id: str,
        request: Request,
        current_user: dict[str, Any] = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ):
        if current_user["role"] not in ("department_admin", "super_admin"):
            raise HTTPException(status_code=403, detail="Only department admin can upload proof documents")

        existing = await service.get_order_by_id(db, order_id, model_cls=model_cls)
        if not existing:
            raise HTTPException(status_code=404, detail="Order not found")
        _ensure_order_access(current_user, existing, model_cls)

        form = await request.form(max_part_size=MAX_FORM_PART_SIZE)
        files = [v for _, v in form.multi_items() if isinstance(v, UploadFile)]
        if not files:
            raise HTTPException(status_code=400, detail="No proof documents uploaded")

        proof_items = []
        for f in files[:10]:
            content = await validate_upload_file(f)
            b64 = base64.b64encode(content).decode("ascii")
            proof_items.append(
                {
                    "proof": f"data:{f.content_type};base64,{b64}",
                    "filename": f.filename,
                    "mimetype": f.content_type,
                }
            )

        order = await service.add_order_proofs(db, order_id, proof_items, model_cls=model_cls)
        return send_success("Order updated successfully", order)

    @router.patch("/{order_id}/proofs/verify")
    async def verify_order_proof(
        order_id: str,
        payload: VerifyProofSchema,
        current_user: dict[str, Any] = Depends(
            require_roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN, Role.MANAGER)
        ),
        db: AsyncSession = Depends(get_db),
    ):
        existing = await service.get_order_by_id(db, order_id, model_cls=model_cls)
        if not existing:
            raise HTTPException(status_code=404, detail="Order not found")
        _ensure_order_access(current_user, existing, model_cls)
        order = await service.verify_order_proof(
            db, order_id, payload.model_dump(), model_cls=model_cls
        )
        return send_success("Order updated successfully", order)

    return router


order_router = build_order_router(Order, "/api/v1/orders", "Orders")
event_order_router = build_order_router(EventOrder, "/api/v1/event-orders", "Event Orders")
xerox_order_router = build_order_router(XeroxOrder, "/api/v1/xerox-orders", "Xerox Orders")
router = order_router
