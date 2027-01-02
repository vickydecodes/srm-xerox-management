from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.database import get_db
from app.core.constants.roles import Role
from app.core.dependencies.access import require_roles
from app.core.dependencies.auth import get_current_user
from app.core.utils.response import send_created, send_paginated, send_success
from app.modules.branch import schemas, service

router = APIRouter(prefix="/api/v1/branches", tags=["Branches"])


@router.post("")
async def create_branch(
    payload: schemas.BranchCreate,
    _user: dict = Depends(require_roles(Role.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    branch = await service.create_branch(db, payload.name, payload.code)
    return send_created("Branch", service.serialize_branch(branch))


@router.get("")
async def get_all_branches(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=200),
    full: bool = Query(False),
    search: str | None = None,
    sortBy: str | None = None,
    order: str = "asc",
    active: bool | None = None,
    deleted: bool | None = None,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    branches, total = await service.get_all_branches(
        db,
        role=user.get("role"),
        page=page,
        limit=limit,
        full=full,
        search=search,
        sort_by=sortBy,
        order=order,
        active=active,
        deleted=deleted,
    )
    return send_paginated(
        "branch",
        [service.serialize_branch(b) for b in branches],
        total=total,
        page=1 if full else page,
        limit=max(total, 1) if full else limit,
    )


@router.get("/{branch_id}")
async def get_branch_by_id(
    branch_id: str,
    _user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    branch = await service.get_branch_by_id(db, branch_id)
    if not branch:
        raise HTTPException(status_code=404, detail="branch not found")
    return send_success("branch fetched successfully", service.serialize_branch(branch))


@router.put("/{branch_id}")
async def update_branch(
    branch_id: str,
    payload: schemas.BranchUpdate,
    _user: dict = Depends(require_roles(Role.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    branch = await service.update_branch(db, branch_id, payload.model_dump(exclude_unset=True))
    if not branch:
        raise HTTPException(status_code=404, detail="branch not found")
    return send_success("branch updated successfully", service.serialize_branch(branch))


@router.delete("/{branch_id}")
async def delete_branch(
    branch_id: str,
    _user: dict = Depends(require_roles(Role.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    branch = await service.remove_branch(db, branch_id)
    if not branch:
        raise HTTPException(status_code=404, detail="branch not found")
    return send_success("branch deleted successfully", service.serialize_branch(branch))


@router.patch("/{branch_id}/active-status")
async def set_branch_active_status(
    branch_id: str,
    payload: schemas.BranchActiveStatus,
    _user: dict = Depends(require_roles(Role.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    branch = await service.set_branch_active_status(db, branch_id, payload.active)
    if not branch:
        raise HTTPException(status_code=404, detail="branch not found")
    return send_success("branch status updated successfully", service.serialize_branch(branch))


@router.put("/{branch_id}/retrieve")
async def retrieve_branch(
    branch_id: str,
    _user: dict = Depends(require_roles(Role.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    branch = await service.retrieve_branch(db, branch_id)
    if not branch:
        raise HTTPException(status_code=404, detail="branch not found")
    return send_success("branch retrieved successfully", service.serialize_branch(branch))


@router.delete("/{branch_id}/erase")
async def erase_branch(
    branch_id: str,
    _user: dict = Depends(require_roles(Role.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    branch = await service.erase_branch(db, branch_id)
    if not branch:
        raise HTTPException(status_code=404, detail="branch not found")
    return send_success("branch permanently deleted", service.serialize_branch(branch))
