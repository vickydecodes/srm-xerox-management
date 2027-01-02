from typing import Any
from fastapi import Depends, HTTPException

from app.core.constants.roles import Role
from app.core.dependencies.auth import get_current_user


def _extract_id(value: Any) -> str | None:
    if isinstance(value, dict):
        return value.get("_id") or value.get("id")
    if value is None or value == "":
        return None
    return str(value)


def require_roles(*allowed_roles: Role | str):
    allowed = {r.value if isinstance(r, Role) else r for r in allowed_roles}

    async def checker(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
        if user.get("role") not in allowed:
            raise HTTPException(
                status_code=403,
                detail="You do not have permission for this action",
            )
        return user

    return checker


def get_scope_filter(user: dict[str, Any]) -> dict[str, Any]:
    """
    Fail-closed role-based data scoping matching Node's accessControl middleware.
    Returns a dict of mandatory column filters for the caller's role.
    """
    role = user.get("role")
    branch_id = _extract_id(user.get("branch"))
    dept_id = _extract_id(user.get("department"))
    shop_id = _extract_id(user.get("shop"))
    user_id = _extract_id(user.get("id") or user.get("_id"))

    if role == Role.SUPER_ADMIN.value:
        return {}

    if role == Role.SHOP_ADMIN.value:
        if not shop_id:
            raise HTTPException(status_code=403, detail="Shop is not assigned to your account")
        return {"shop": shop_id}

    if role == Role.STAFF.value:
        scope: dict[str, Any] = {}
        if user_id:
            scope["createdBy"] = user_id
        if shop_id:
            scope["shop"] = shop_id
        if branch_id:
            scope["branch"] = branch_id
        return scope

    if role in (Role.BRANCH_ADMIN.value, Role.MANAGER.value):
        if not branch_id:
            raise HTTPException(status_code=403, detail="Branch is not assigned to your account")
        return {"branch": branch_id}

    if role == Role.DEPARTMENT_ADMIN.value:
        if not branch_id or not dept_id:
            raise HTTPException(
                status_code=403,
                detail="Branch or department is not assigned to your account",
            )
        return {"branch": branch_id, "department": dept_id}

    raise HTTPException(status_code=403, detail="Invalid role")
