from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.database import get_db
from app.config.settings import settings
from app.core.constants.roles import Role
from app.core.dependencies.access import require_roles
from app.core.dependencies.auth import create_access_token, get_current_user
from app.core.middlewares.rate_limit import limiter
from app.core.utils.response import send_success
from app.modules.auth import schemas, service

router = APIRouter(prefix="/api/v1/auths", tags=["Auth"])

SHORT_AGE_SECONDS = 24 * 3600        # 1 day
LONG_AGE_SECONDS = 7 * 24 * 3600     # 7 days


def _cookie_kwargs(max_age: int | None = None) -> dict:
    is_prod = settings.NODE_ENV.lower() == "production"
    opts: dict = {
        "httponly": True,
        "secure": is_prod,
        "samesite": "none" if is_prod else "lax",
    }
    if max_age is not None:
        opts["max_age"] = max_age
    return opts


LOGIN_RATE_LIMIT = "15/15minutes" if settings.NODE_ENV.lower() == "production" else "500/15minutes"


@router.post("/login")
@limiter.limit(LOGIN_RATE_LIMIT)
async def login(
    request: Request,
    response: Response,
    payload: schemas.LoginRequest,
    db: AsyncSession = Depends(get_db),
):
    user = await service.authenticate_user(db, payload.login_id, payload.password)
    expires_hours = 24 * 7 if payload.rememberMe else 24
    token_payload = {
        "id": user.id,
        "loginId": user.login_id,
        "role": user.role,
        "branch": user.branch or "",
        "department": user.department or "",
        "shop": user.shop or "",
        "active": user.active,
    }
    token = create_access_token(token_payload, expires_hours=expires_hours)

    user_data = await service.serialize_user_populated(db, user)
    res = send_success(
        "User fetched successfully",
        {**user_data, "token": token},
    )
    res.set_cookie(
        key="access_token",
        value=token,
        **_cookie_kwargs(LONG_AGE_SECONDS if payload.rememberMe else SHORT_AGE_SECONDS),
    )
    return res


@router.get("/me")
async def me(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user = await service.get_user_by_id(db, str(current_user.get("id")))
    return send_success("User fetched successfully", await service.serialize_user_populated(db, user))


@router.post("/logout")
async def logout():
    res = send_success("Logout successful", None)
    res.delete_cookie("access_token", **_cookie_kwargs())
    return res


@router.post("/change-password")
async def change_password(
    payload: schemas.ChangePasswordRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await service.change_password(
        db,
        str(current_user.get("id")),
        payload.currentPassword,
        payload.newPassword,
    )
    return send_success("Password changed successfully", None)


@router.post("/admin/reset-password")
async def admin_reset_password(
    payload: schemas.AdminResetPasswordRequest,
    _admin: dict = Depends(require_roles(Role.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    await service.admin_reset_password(db, payload.targetId, payload.newPassword)
    return send_success("Password reset successfully", None)
