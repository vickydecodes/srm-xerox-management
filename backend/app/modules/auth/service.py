import bcrypt
from fastapi import HTTPException
from fastapi.concurrency import run_in_threadpool
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.utils.lookups import fetch_branch_map, fetch_dept_map, fetch_shop_map
from app.modules.user.models import User


def serialize_user(user: User) -> dict:
    return {
        "_id": user.id,
        "id": user.id,
        "name": user.name,
        "login_id": user.login_id,
        "email": user.email,
        "phone": user.phone,
        "address": user.address,
        "role": user.role,
        "branch": user.branch,
        "department": user.department,
        "shop": user.shop,
        "active": user.active,
        "deleted": user.deleted,
        "createdAt": user.createdAt.isoformat() if user.createdAt else None,
        "updatedAt": user.updatedAt.isoformat() if user.updatedAt else None,
    }


async def serialize_user_populated(db: AsyncSession, user: User) -> dict:
    data = serialize_user(user)
    if user.branch:
        b = (await fetch_branch_map(db, [user.branch])).get(user.branch)
        if b:
            data["branch"] = b
    if user.department:
        d = (await fetch_dept_map(db, [user.department])).get(user.department)
        if d:
            data["department"] = d
    if user.shop:
        s = (await fetch_shop_map(db, [user.shop])).get(user.shop)
        if s:
            data["shop"] = s
    return data


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            hashed_password.encode("utf-8"),
        )
    except Exception:
        return False


def hash_password(plain_password: str) -> str:
    return bcrypt.hashpw(
        plain_password.encode("utf-8"),
        bcrypt.gensalt(rounds=10),
    ).decode("utf-8")


async def verify_password_async(plain_password: str, hashed_password: str) -> bool:
    return await run_in_threadpool(verify_password, plain_password, hashed_password)


async def hash_password_async(plain_password: str) -> str:
    return await run_in_threadpool(hash_password, plain_password)


async def authenticate_user(db: AsyncSession, login_id: str, password: str) -> User:
    result = await db.execute(
        select(User).where(User.login_id == login_id, User.deleted.is_(False))
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.active is False:
        raise HTTPException(
            status_code=401,
            detail="Your account has been deactivated. Please contact admin.",
        )
    if not await verify_password_async(password, user.password):
        raise HTTPException(status_code=401, detail="Invalid password")
    return user


async def get_user_by_id(db: AsyncSession, user_id: str) -> User:
    result = await db.execute(
        select(User).where(User.id == user_id, User.deleted.is_(False))
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


async def change_password(
    db: AsyncSession,
    user_id: str,
    old_password: str,
    new_password: str,
) -> None:
    user = await get_user_by_id(db, user_id)
    if not await verify_password_async(old_password, user.password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    user.password = await hash_password_async(new_password)
    await db.commit()


async def admin_reset_password(
    db: AsyncSession,
    target_user_id: str,
    new_password: str,
) -> None:
    user = await get_user_by_id(db, target_user_id)
    user.password = await hash_password_async(new_password)
    await db.commit()
