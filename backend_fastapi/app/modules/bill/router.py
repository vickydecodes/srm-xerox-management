from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.database import get_db
from app.core.constants.roles import Role
from app.core.dependencies.access import require_roles
from app.core.dependencies.auth import get_current_user
from app.core.utils.export import (
    generate_department_report_docx_bytes,
    generate_department_report_pdf_bytes,
    generate_document_docx_bytes,
    generate_document_pdf_bytes,
)
from app.core.utils.response import send_created, send_paginated, send_success
from app.modules.bill import service
from app.modules.setting import service as setting_service
from app.modules.bill.schemas import (
    CreateBillSchema,
    CreditBillActionSchema,
    SetBillActiveStatusSchema,
    UpdateBillSchema,
)
from app.modules.department.models import Department

_BILL_ALLOWED_ROLES = (
    Role.SUPER_ADMIN,
    Role.BRANCH_ADMIN,
    Role.MANAGER,
    Role.DEPARTMENT_ADMIN,
    Role.SHOP_ADMIN,
)

router = APIRouter(
    prefix="/api/v1/bills",
    tags=["Bills"],
    dependencies=[Depends(require_roles(*_BILL_ALLOWED_ROLES))],
)


def _is_shop_or_super(role: str | None) -> bool:
    return role in ("shop_admin", "super_admin")


def _extract_id(val: Any) -> str:
    if not val:
        return ""
    if isinstance(val, dict):
        return str(val.get("_id") or val.get("id") or "")
    return str(val)


async def _ensure_dept_access(db: AsyncSession, user: dict[str, Any], dept_id: str) -> None:
    role = user.get("role")
    if role == "department_admin":
        user_dept = str(user.get("department") or "")
        if not user_dept or user_dept != dept_id:
            raise HTTPException(status_code=403, detail="Access denied to bills for this department")
    elif role in ("branch_admin", "manager"):
        user_branch = str(user.get("branch") or "")
        res = await db.execute(select(Department).where(Department.id == dept_id))
        dept = res.scalar_one_or_none()
        if not user_branch or not dept or str(dept.branch or "") != user_branch:
            raise HTTPException(status_code=403, detail="Access denied to bills for this department")


async def _ensure_bill_access(db: AsyncSession, user: dict[str, Any], bill: dict[str, Any]) -> None:
    role = user.get("role")
    if role == "department_admin":
        user_dept = str(user.get("department") or "")
        if not user_dept or bill.get("paymentMethod") != "CREDIT" or _extract_id(bill.get("department")) != user_dept:
            raise HTTPException(status_code=403, detail="Access denied to this bill")
    elif role in ("branch_admin", "manager"):
        user_branch = str(user.get("branch") or "")
        if not user_branch:
            raise HTTPException(status_code=403, detail="Access denied to this bill")
        is_branch = _extract_id(bill.get("branch")) == user_branch
        if not is_branch and bill.get("department"):
            res = await db.execute(
                select(Department).where(Department.id == _extract_id(bill.get("department")))
            )
            dept = res.scalar_one_or_none()
            if dept and str(dept.branch or "") == user_branch:
                is_branch = True
        if bill.get("paymentMethod") != "CREDIT" or not is_branch:
            raise HTTPException(status_code=403, detail="Access denied to this bill")
    elif role == "shop_admin":
        user_shop = str(user.get("shop") or "")
        bill_shop = _extract_id(bill.get("shop"))
        if not user_shop or (bill_shop and bill_shop != user_shop):
            raise HTTPException(status_code=403, detail="Access denied to this bill")


@router.post("")
async def create_bill(
    payload: CreateBillSchema,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    role = current_user.get("role")
    if not _is_shop_or_super(role):
        raise HTTPException(status_code=403, detail="Only shop admin and super admin can create bills")
    data = payload.model_dump(exclude_unset=True)
    if role == "shop_admin":
        user_shop = str(current_user.get("shop") or "")
        if not user_shop:
            raise HTTPException(status_code=403, detail="Shop admin must be assigned to a shop")
        data["shop"] = user_shop
    elif not data.get("shop") and current_user.get("shop"):
        data["shop"] = str(current_user["shop"])
    bill = await service.create_bill(db, data, current_user["id"])
    return send_created("Bill", bill)


@router.get("")
async def get_all_bills(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    full: bool = Query(False),
    search: str | None = Query(None),
    sortBy: str = Query("createdAt"),
    order: str | None = Query(None),
    sortOrder: str = Query("desc"),
    status: str | None = Query(None),
    paymentMethod: str | None = Query(None),
    department: str | None = Query(None),
    branch: str | None = Query(None),
    createdBy: str | None = Query(None),
    deleted: bool = Query(False),
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await service.get_all_bills(
        db,
        current_user,
        page=page,
        limit=limit,
        full=full,
        search=search,
        sort_by=sortBy,
        sort_order=order or sortOrder,
        status=status,
        payment_method=paymentMethod,
        department=department,
        branch=branch,
        created_by=createdBy,
        deleted=deleted,
    )
    return send_paginated("bill", result["data"], result["total"], result["page"], result["limit"])


@router.get("/department/{dept_id}/report/pdf")
async def download_department_bill_report_pdf(
    dept_id: str,
    from_date: str | None = Query(None, alias="from"),
    to_date: str | None = Query(None, alias="to"),
    status: str | None = Query(None),
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _ensure_dept_access(db, current_user, dept_id)
    report = await service.get_department_bill_report(
        db, dept_id, from_date=from_date, to_date=to_date, status=status
    )
    settings_obj = await setting_service.get_settings(db)
    settings = setting_service.serialize_setting(settings_obj)
    pdf_bytes = await run_in_threadpool(generate_department_report_pdf_bytes, report, settings)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'inline; filename="department-report-{dept_id}.pdf"'},
    )


@router.get("/department/{dept_id}/report/docx")
async def download_department_bill_report_docx(
    dept_id: str,
    from_date: str | None = Query(None, alias="from"),
    to_date: str | None = Query(None, alias="to"),
    status: str | None = Query(None),
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _ensure_dept_access(db, current_user, dept_id)
    report = await service.get_department_bill_report(
        db, dept_id, from_date=from_date, to_date=to_date, status=status
    )
    settings_obj = await setting_service.get_settings(db)
    settings = setting_service.serialize_setting(settings_obj)
    docx_bytes = await run_in_threadpool(generate_department_report_docx_bytes, report, settings)
    return Response(
        content=docx_bytes,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="department-report-{dept_id}.docx"'},
    )


@router.get("/department/{dept_id}/report")
async def get_department_bill_report(
    dept_id: str,
    from_date: str | None = Query(None, alias="from"),
    to_date: str | None = Query(None, alias="to"),
    status: str | None = Query(None),
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _ensure_dept_access(db, current_user, dept_id)
    report = await service.get_department_bill_report(
        db, dept_id, from_date=from_date, to_date=to_date, status=status
    )
    return send_success("Department bill report fetched successfully", report)


@router.get("/department/{dept_id}")
async def get_bills_by_department(
    dept_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _ensure_dept_access(db, current_user, dept_id)
    result = await service.get_bills_by_department(db, dept_id, current_user.get("role"))
    return send_paginated("bill", result["data"], result["total"], result["page"], result["limit"])


@router.get("/{bill_id}/pdf")
async def download_bill_pdf(
    bill_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    bill = await service.get_bill_by_id(db, bill_id)
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    await _ensure_bill_access(db, current_user, bill)
    shop_id = _extract_id(bill.get("shop")) or (
        bill["createdBy"].get("shop") if isinstance(bill.get("createdBy"), dict) else None
    ) or None
    settings_obj = await setting_service.get_settings(db, shop_id=shop_id)
    settings = setting_service.serialize_setting(settings_obj)
    pdf_bytes = await run_in_threadpool(generate_document_pdf_bytes, bill, settings)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'inline; filename="bill-{bill_id}.pdf"'},
    )


@router.get("/{bill_id}/docx")
async def download_bill_docx(
    bill_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    bill = await service.get_bill_by_id(db, bill_id)
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    await _ensure_bill_access(db, current_user, bill)
    shop_id = _extract_id(bill.get("shop")) or (
        bill["createdBy"].get("shop") if isinstance(bill.get("createdBy"), dict) else None
    ) or None
    settings_obj = await setting_service.get_settings(db, shop_id=shop_id)
    settings = setting_service.serialize_setting(settings_obj)
    docx_bytes = await run_in_threadpool(generate_document_docx_bytes, bill, settings)
    return Response(
        content=docx_bytes,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="bill-{bill_id}.docx"'},
    )


@router.get("/{bill_id}")
async def get_bill_by_id(
    bill_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    bill = await service.get_bill_by_id(db, bill_id)
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    await _ensure_bill_access(db, current_user, bill)
    return send_success("Bill fetched successfully", bill)


@router.put("/{bill_id}")
async def update_bill(
    bill_id: str,
    payload: UpdateBillSchema,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not _is_shop_or_super(current_user.get("role")):
        raise HTTPException(status_code=403, detail="Only shop users and super admin can edit bills")
    existing = await service.get_bill_by_id(db, bill_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Bill not found")
    await _ensure_bill_access(db, current_user, existing)
    data = payload.model_dump(exclude_unset=True)
    if current_user.get("role") in ("shop_admin", "staff"):
        data.pop("shop", None)
    bill = await service.update_bill(db, bill_id, data)
    return send_success("Bill updated successfully", bill)


@router.delete("/{bill_id}")
async def delete_bill(
    bill_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not _is_shop_or_super(current_user.get("role")):
        raise HTTPException(status_code=403, detail="Only shop users and super admin can delete bills")
    existing = await service.get_bill_by_id(db, bill_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Bill not found")
    await _ensure_bill_access(db, current_user, existing)
    bill = await service.remove_bill(db, bill_id)
    return send_success("Bill deleted successfully", bill)


@router.patch("/{bill_id}/active-status")
async def set_bill_active_status(
    bill_id: str,
    payload: SetBillActiveStatusSchema,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not _is_shop_or_super(current_user.get("role")):
        raise HTTPException(status_code=403, detail="Only shop users and super admin can modify bill status")
    existing = await service.get_bill_by_id(db, bill_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Bill not found")
    await _ensure_bill_access(db, current_user, existing)
    bill = await service.set_bill_active_status(db, bill_id, payload.active)
    return send_success("Bill status updated successfully", bill)


@router.put("/{bill_id}/retrieve")
async def retrieve_bill(
    bill_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not _is_shop_or_super(current_user.get("role")):
        raise HTTPException(status_code=403, detail="Only shop users and super admin can retrieve bills")
    existing = await service.get_bill_by_id(db, bill_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Bill not found")
    await _ensure_bill_access(db, current_user, existing)
    bill = await service.retrieve_bill(db, bill_id)
    return send_success("Bill retrieved successfully", bill)


@router.delete("/{bill_id}/erase")
async def erase_bill(
    bill_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not _is_shop_or_super(current_user.get("role")):
        raise HTTPException(status_code=403, detail="Only shop users and super admin can permanently delete bills")
    existing = await service.get_bill_by_id(db, bill_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Bill not found")
    await _ensure_bill_access(db, current_user, existing)
    bill = await service.erase_bill(db, bill_id)
    return send_success("Bill permanently deleted", bill)


@router.patch("/{bill_id}/approve-credit")
async def approve_credit_bill(
    bill_id: str,
    payload: CreditBillActionSchema = CreditBillActionSchema(),
    current_user: dict[str, Any] = Depends(
        require_roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN, Role.MANAGER, Role.DEPARTMENT_ADMIN)
    ),
    db: AsyncSession = Depends(get_db),
):
    existing = await service.get_bill_by_id(db, bill_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Bill not found")
    await _ensure_bill_access(db, current_user, existing)
    bill = await service.approve_credit_bill(db, bill_id, current_user["id"], payload.remarks)
    return send_success("Bill updated successfully", bill)


@router.patch("/{bill_id}/reject-credit")
async def reject_credit_bill(
    bill_id: str,
    payload: CreditBillActionSchema = CreditBillActionSchema(),
    current_user: dict[str, Any] = Depends(
        require_roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN, Role.MANAGER, Role.DEPARTMENT_ADMIN)
    ),
    db: AsyncSession = Depends(get_db),
):
    existing = await service.get_bill_by_id(db, bill_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Bill not found")
    await _ensure_bill_access(db, current_user, existing)
    bill = await service.reject_credit_bill(db, bill_id, current_user["id"], payload.remarks)
    return send_success("Bill updated successfully", bill)
