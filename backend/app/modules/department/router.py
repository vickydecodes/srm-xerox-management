from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.database import get_db
from app.core.constants.roles import Role
from app.core.dependencies.access import get_scope_filter, require_roles
from app.core.dependencies.auth import get_current_user
from app.core.utils.response import send_created, send_paginated, send_success
from app.modules.department import schemas, service

router = APIRouter(prefix="/api/v1/departments", tags=["Departments"])


@router.post("")
async def create_department(
    payload: schemas.DepartmentCreate,
    user: dict = Depends(require_roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN, Role.MANAGER)),
    db: AsyncSession = Depends(get_db),
):
    branch = payload.branch or user.get("branch") or user.get("branchId") or None
    _enforce_dept_branch_scope(user, branch)
    dept = await service.create_department(db, payload.name, payload.code, branch)
    return send_created("Department", service.serialize_department(dept))


@router.get("")
async def get_all_departments(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=200),
    full: bool = Query(False),
    search: str | None = None,
    sortBy: str | None = None,
    order: str = "asc",
    branch: str | None = None,
    active: bool | None = None,
    deleted: bool | None = None,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    scope = get_scope_filter(user)
    effective_branch = scope.get("branch") or branch
    items, total = await service.get_all_departments(
        db,
        role=user.get("role"),
        page=page,
        limit=limit,
        full=full,
        search=search,
        sort_by=sortBy,
        order=order,
        branch=effective_branch,
        active=active,
        deleted=deleted,
    )
    return send_paginated(
        "department",
        items,
        total=total,
        page=1 if full else page,
        limit=max(total, 1) if full else limit,
    )


@router.get("/{dept_id}")
async def get_department_by_id(
    dept_id: str,
    _user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    dept = await service.get_department_by_id(db, dept_id)
    if not dept:
        raise HTTPException(status_code=404, detail="department not found")
    return send_success("department fetched successfully", service.serialize_department(dept))


def _enforce_dept_branch_scope(caller: dict, dept_branch: str | None) -> None:
    if caller.get("role") == Role.SUPER_ADMIN.value:
        return
    caller_branch = str(caller.get("branch") or "")
    if not caller_branch or str(dept_branch or "") != caller_branch:
        raise HTTPException(
            status_code=403,
            detail="You can only manage departments within your own branch",
        )


@router.put("/{dept_id}")
async def update_department(
    dept_id: str,
    payload: schemas.DepartmentUpdate,
    caller: dict = Depends(require_roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN, Role.MANAGER)),
    db: AsyncSession = Depends(get_db),
):
    existing = await service.get_department_by_id(db, dept_id)
    if not existing:
        raise HTTPException(status_code=404, detail="department not found")
    _enforce_dept_branch_scope(caller, existing.branch)
    update_data = payload.model_dump(exclude_unset=True)
    if "branch" in update_data:
        _enforce_dept_branch_scope(caller, update_data.get("branch"))
    dept = await service.update_department(db, dept_id, update_data)
    return send_success("department updated successfully", service.serialize_department(dept))


@router.delete("/{dept_id}")
async def delete_department(
    dept_id: str,
    caller: dict = Depends(require_roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN, Role.MANAGER)),
    db: AsyncSession = Depends(get_db),
):
    existing = await service.get_department_by_id(db, dept_id)
    if not existing:
        raise HTTPException(status_code=404, detail="department not found")
    _enforce_dept_branch_scope(caller, existing.branch)
    dept = await service.remove_department(db, dept_id)
    return send_success("department deleted successfully", service.serialize_department(dept))


@router.patch("/{dept_id}/active-status")
async def set_department_active_status(
    dept_id: str,
    payload: schemas.DepartmentActiveStatus,
    caller: dict = Depends(require_roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN, Role.MANAGER)),
    db: AsyncSession = Depends(get_db),
):
    existing = await service.get_department_by_id(db, dept_id)
    if not existing:
        raise HTTPException(status_code=404, detail="department not found")
    _enforce_dept_branch_scope(caller, existing.branch)
    dept = await service.set_department_active_status(db, dept_id, payload.active)
    return send_success("department status updated successfully", service.serialize_department(dept))


@router.put("/{dept_id}/retrieve")
async def retrieve_department(
    dept_id: str,
    caller: dict = Depends(require_roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN, Role.MANAGER)),
    db: AsyncSession = Depends(get_db),
):
    existing = await service.get_department_by_id(db, dept_id)
    if not existing:
        raise HTTPException(status_code=404, detail="department not found")
    _enforce_dept_branch_scope(caller, existing.branch)
    dept = await service.retrieve_department(db, dept_id)
    return send_success("department retrieved successfully", service.serialize_department(dept))


@router.delete("/{dept_id}/erase")
async def erase_department(
    dept_id: str,
    caller: dict = Depends(require_roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    existing = await service.get_department_by_id(db, dept_id)
    if not existing:
        raise HTTPException(status_code=404, detail="department not found")
    _enforce_dept_branch_scope(caller, existing.branch)
    await service.erase_department(db, dept_id)
    return send_success("department deleted successfully", None)


@router.post("/{dept_id}/clear-credit")
async def clear_credit(
    dept_id: str,
    payload: schemas.ClearCreditRequest,
    user: dict = Depends(require_roles(Role.SHOP_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    dept = await service.clear_credit(
        db,
        dept_id,
        str(user.get("id")),
        bill_ids=payload.billIds,
        amount=payload.amount,
        payment_method=payload.paymentMethod,
        other_payment_method=payload.otherPaymentMethod,
        remarks=payload.remarks,
    )
    if not dept:
        raise HTTPException(status_code=404, detail="department not found")
    return send_success("department updated successfully", service.serialize_department(dept))
