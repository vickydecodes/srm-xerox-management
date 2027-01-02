from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.database import get_db
from app.core.dependencies.auth import get_current_user
from app.core.utils.response import send_success
from app.modules.dashboard import service

router = APIRouter(prefix="/api/v1/dashboards", tags=["Dashboards"])


def _require_role(user: dict[str, Any], *roles: str) -> None:
    if user.get("role") not in roles:
        raise HTTPException(
            status_code=403,
            detail="Access denied: Insufficient permissions for this dashboard",
        )


@router.get("/super-admin")
async def super_admin_dashboard(
    variant: str | None = Query(None),
    lt: str | None = Query(None),
    gt: str | None = Query(None),
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _require_role(current_user, "super_admin")
    data = await service.get_super_admin_dashboard(db, variant=variant, lt=lt, gt=gt)
    return send_success("Super Admin Dashboard metrics fetched successfully", data)


@router.get("/branch-admin")
async def branch_admin_dashboard(
    variant: str | None = Query(None),
    lt: str | None = Query(None),
    gt: str | None = Query(None),
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _require_role(current_user, "branch_admin", "manager")
    branch = current_user.get("branch")
    if not branch:
        raise HTTPException(status_code=400, detail="User is not assigned to any branch")
    data = await service.get_branch_admin_dashboard(db, str(branch), variant=variant, lt=lt, gt=gt)
    return send_success("Branch Admin Dashboard metrics fetched successfully", data)


@router.get("/manager")
async def manager_dashboard(
    variant: str | None = Query(None),
    lt: str | None = Query(None),
    gt: str | None = Query(None),
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _require_role(current_user, "manager", "branch_admin")
    branch = current_user.get("branch")
    if not branch:
        raise HTTPException(status_code=400, detail="User is not assigned to any branch")
    data = await service.get_branch_admin_dashboard(db, str(branch), variant=variant, lt=lt, gt=gt)
    return send_success("Branch Admin Dashboard metrics fetched successfully", data)


@router.get("/department-admin")
async def department_admin_dashboard(
    variant: str | None = Query(None),
    lt: str | None = Query(None),
    gt: str | None = Query(None),
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _require_role(current_user, "department_admin")
    dept = current_user.get("department")
    if not dept:
        raise HTTPException(status_code=400, detail="User is not assigned to any department")
    data = await service.get_department_admin_dashboard(db, str(dept), variant=variant, lt=lt, gt=gt)
    return send_success("Department Admin Dashboard metrics fetched successfully", data)


@router.get("/shop-admin")
async def shop_admin_dashboard(
    variant: str | None = Query(None),
    lt: str | None = Query(None),
    gt: str | None = Query(None),
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _require_role(current_user, "shop_admin")
    shop = current_user.get("shop")
    if not shop:
        raise HTTPException(status_code=400, detail="User is not assigned to any shop")
    data = await service.get_shop_admin_dashboard(db, str(shop), variant=variant, lt=lt, gt=gt)
    return send_success("Shop Admin Dashboard metrics fetched successfully", data)


@router.get("/staff")
async def staff_dashboard(
    variant: str | None = Query(None),
    lt: str | None = Query(None),
    gt: str | None = Query(None),
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _require_role(current_user, "staff")
    data = await service.get_staff_dashboard(db, current_user["id"], variant=variant, lt=lt, gt=gt)
    return send_success("Staff Dashboard metrics fetched successfully", data)
