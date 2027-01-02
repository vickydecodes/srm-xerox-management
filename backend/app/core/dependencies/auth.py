from datetime import datetime, timedelta, timezone
from typing import Any
import jwt
from fastapi import Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.database import get_db
from app.config.settings import settings
from app.modules.user.models import User

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 24


def create_access_token(payload: dict[str, Any], expires_hours: int = ACCESS_TOKEN_EXPIRE_HOURS) -> str:
    to_encode = payload.copy()
    expire = datetime.now(timezone.utc) + timedelta(hours=expires_hours)
    to_encode.update({"exp": expire, "iat": datetime.now(timezone.utc)})
    return jwt.encode(to_encode, settings.JWT_SECRET, algorithm=ALGORITHM)


def decode_access_token(token: str) -> dict[str, Any]:
    try:
        return jwt.decode(token, settings.JWT_SECRET, algorithms=[ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Session expired. Please login again.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid authentication token")


def _extract_token(request: Request) -> str | None:
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        return auth_header.split(" ", 1)[1].strip()
    cookie_token = request.cookies.get("access_token")
    if cookie_token:
        return cookie_token
    if request.method == "GET" and request.url.path.rstrip("/").endswith(("/pdf", "/docx")):
        query_token = request.query_params.get("token")
        if query_token:
            return query_token
    return None


async def get_current_user(
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    token = _extract_token(request)
    if not token:
        raise HTTPException(status_code=401, detail="Unauthenticated")
    user = decode_access_token(token)
    user_id = user.get("id") or user.get("_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid authentication token")

    row = (
        await db.execute(
            select(
                User.active,
                User.deleted,
                User.role,
                User.branch,
                User.department,
                User.shop,
            ).where(User.id == user_id)
        )
    ).first()
    if row is None or row.deleted:
        raise HTTPException(
            status_code=401,
            detail="Your account is no longer active. Please contact admin.",
        )
    if row.active is False:
        raise HTTPException(
            status_code=401,
            detail="Your account has been deactivated. Please contact admin.",
        )
    if row.role != user.get("role"):
        raise HTTPException(
            status_code=401,
            detail="Your account role has changed. Please login again.",
        )
    user["role"] = row.role
    user["branch"] = row.branch or ""
    user["department"] = row.department or ""
    user["shop"] = row.shop or ""
    return user
