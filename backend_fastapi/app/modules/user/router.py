from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.database import get_db
from app.core.constants.roles import Role
from app.core.dependencies.access import get_scope_filter, require_roles
from app.core.dependencies.auth import get_current_user
from app.core.utils.response import send_created, send_paginated, send_success
from app.modules.user import schemas, service

router = APIRouter(prefix="/api/v1/users", tags=["Users"])


_ADMIN_USER_ROLES = (Role.SUPER_ADMIN, Role.BRANCH_ADMIN, Role.MANAGER)
_ERASE_USER_ROLES = (Role.SUPER_ADMIN, Role.BRANCH_ADMIN)


def _allowed_target_roles_for_caller(caller_role: str | None) -> set[str]:
    if caller_role == Role.SUPER_ADMIN.value:
        return {r.value for r in Role}
    if caller_role == Role.BRANCH_ADMIN.value:
        return {Role.DEPARTMENT_ADMIN.value, Role.MANAGER.value}
    if caller_role == Role.MANAGER.value:
        return {Role.DEPARTMENT_ADMIN.value}
    return set()


def _enforce_user_target_scope(
    caller: dict,
    target_role: str | None,
    target_branch: str | None,
) -> None:
    caller_role = caller.get("role")
    if caller_role == Role.SUPER_ADMIN.value:
        return
    allowed = _allowed_target_roles_for_caller(caller_role)
    if target_role and target_role not in allowed:
        raise HTTPException(
            status_code=403,
            detail="You do not have permission to manage this user role",
        )
    caller_branch = str(caller.get("branch") or "")
    if not caller_branch or str(target_branch or "") != caller_branch:
        raise HTTPException(
            status_code=403,
            detail="You can only manage users within your own branch",
        )


@router.post("")
async def create_user(
    payload: schemas.UserCreate,
    caller: dict = Depends(require_roles(*_ADMIN_USER_ROLES)),
    db: AsyncSession = Depends(get_db),
):
    target_branch = payload.branch or caller.get("branch")
    _enforce_user_target_scope(caller, payload.role, target_branch)
    data = payload.model_dump()
    if caller.get("role") != Role.SUPER_ADMIN.value and not data.get("branch"):
        data["branch"] = caller.get("branch")
    created = await service.create_user(db, data)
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
    caller: dict = Depends(require_roles(*_ADMIN_USER_ROLES)),
    db: AsyncSession = Depends(get_db),
):
    existing = await service.get_user_by_id(db, user_id)
    if not existing:
        raise HTTPException(status_code=404, detail="user not found")
    _enforce_user_target_scope(caller, existing.role, existing.branch)
    if payload.role is not None or payload.branch is not None:
        _enforce_user_target_scope(
            caller,
            payload.role or existing.role,
            payload.branch or existing.branch,
        )
    updated = await service.update_user(db, user_id, payload.model_dump(exclude_unset=True))
    return send_success("user updated successfully", updated)


@router.delete("/{user_id}")
async def delete_user(
    user_id: str,
    caller: dict = Depends(require_roles(*_ADMIN_USER_ROLES)),
    db: AsyncSession = Depends(get_db),
):
    existing = await service.get_user_by_id(db, user_id)
    if not existing:
        raise HTTPException(status_code=404, detail="user not found")
    _enforce_user_target_scope(caller, existing.role, existing.branch)
    removed = await service.remove_user(db, user_id)
    return send_success("user deleted successfully", removed)


@router.patch("/{user_id}/active-status")
async def set_user_active_status(
    user_id: str,
    payload: schemas.UserActiveStatus,
    caller: dict = Depends(require_roles(*_ADMIN_USER_ROLES)),
    db: AsyncSession = Depends(get_db),
):
    existing = await service.get_user_by_id(db, user_id)
    if not existing:
        raise HTTPException(status_code=404, detail="user not found")
    _enforce_user_target_scope(caller, existing.role, existing.branch)
    updated = await service.set_user_active_status(db, user_id, payload.active)
    return send_success("user status updated successfully", updated)


@router.put("/{user_id}/retrieve")
async def retrieve_user(
    user_id: str,
    caller: dict = Depends(require_roles(*_ADMIN_USER_ROLES)),
    db: AsyncSession = Depends(get_db),
):
    existing = await service.get_user_by_id(db, user_id)
    if not existing:
        raise HTTPException(status_code=404, detail="user not found")
    _enforce_user_target_scope(caller, existing.role, existing.branch)
    retrieved = await service.retrieve_user(db, user_id)
    return send_success("user retrieved successfully", retrieved)


@router.delete("/{user_id}/erase")
async def erase_user(
    user_id: str,
    caller: dict = Depends(require_roles(*_ERASE_USER_ROLES)),
    db: AsyncSession = Depends(get_db),
):
    existing = await service.get_user_by_id(db, user_id)
    if not existing:
        raise HTTPException(status_code=404, detail="user not found")
    _enforce_user_target_scope(caller, existing.role, existing.branch)
    await service.erase_user(db, user_id)
    return send_success("user deleted successfully", None)
