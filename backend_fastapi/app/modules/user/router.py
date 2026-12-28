from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.database import get_db
from app.core.dependencies.access import get_scope_filter
from app.core.dependencies.auth import get_current_user
from app.core.utils.response import send_created, send_paginated, send_success
from app.modules.user import schemas, service

router = APIRouter(prefix="/api/v1/users", tags=["Users"])


@router.post("")
async def create_user(
    payload: schemas.UserCreate,
    _user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    created = await service.create_user(db, payload.model_dump())
    return send_created("User", created)


@router.get("")
async def get_all_users(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=200),
    search: str | None = None,
    sortBy: str | None = None,
    order: str = "asc",
    role: str | None = None,
    branch: str | None = None,
    department: str | None = None,
    shop: str | None = None,
    active: bool | None = None,
    deleted: bool | None = None,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    scope = get_scope_filter(current_user)
    items, total = await service.get_all_users(
        db,
        caller_role=current_user.get("role"),
        page=page,
        limit=limit,
        search=search,
        sort_by=sortBy,
        order=order,
        role=role,
        branch=scope.get("branch") or branch,
        department=scope.get("department") or department,
        shop=scope.get("shop") or shop,
        active=active,
        deleted=deleted,
    )
    return send_paginated("user", items, total=total, page=page, limit=limit)


@router.get("/{user_id}")
async def get_user_by_id(
    user_id: str,
    _user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user = await service.get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="user not found")
    return send_success("user fetched successfully", (await service.enhance_users(db, [user]))[0])


@router.put("/{user_id}")
async def update_user(
    user_id: str,
    payload: schemas.UserUpdate,
    _user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    updated = await service.update_user(db, user_id, payload.model_dump(exclude_unset=True))
    if not updated:
        raise HTTPException(status_code=404, detail="user not found")
    return send_success("user updated successfully", updated)


@router.delete("/{user_id}")
async def delete_user(
    user_id: str,
    _user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    removed = await service.remove_user(db, user_id)
    if not removed:
        raise HTTPException(status_code=404, detail="user not found")
    return send_success("user deleted successfully", removed)


@router.patch("/{user_id}/active-status")
async def set_user_active_status(
    user_id: str,
    payload: schemas.UserActiveStatus,
    _user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    updated = await service.set_user_active_status(db, user_id, payload.active)
    if not updated:
        raise HTTPException(status_code=404, detail="user not found")
    return send_success("user status updated successfully", updated)


@router.put("/{user_id}/retrieve")
async def retrieve_user(
    user_id: str,
    _user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    retrieved = await service.retrieve_user(db, user_id)
    if not retrieved:
        raise HTTPException(status_code=404, detail="user not found")
    return send_success("user retrieved successfully", retrieved)


@router.delete("/{user_id}/erase")
async def erase_user(
    user_id: str,
    _user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    erased = await service.erase_user(db, user_id)
    if not erased:
        raise HTTPException(status_code=404, detail="user not found")
    return send_success("user deleted successfully", None)
