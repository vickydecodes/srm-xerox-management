import uuid
from datetime import datetime, timezone
from typing import Any
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants.roles import Role
from app.core.utils.counter import next_counter_value
from app.core.utils.pagination import paginate_query
from app.modules.auth.service import hash_password_async
from app.modules.branch.models import Branch
from app.modules.department.models import Department
from app.modules.shop.models import Shop
from app.modules.user.models import User


def serialize_user_doc(
    user: User,
    branch_obj: Branch | None = None,
    dept_obj: Department | None = None,
    shop_obj: Shop | None = None,
) -> dict[str, Any]:
    branch_val: Any = user.branch
    if branch_obj is not None:
        branch_val = {
            "_id": branch_obj.id,
            "id": branch_obj.id,
            "name": branch_obj.name,
            "code": branch_obj.code,
        }
    dept_val: Any = user.department
    if dept_obj is not None:
        dept_val = {
            "_id": dept_obj.id,
            "id": dept_obj.id,
            "name": dept_obj.name,
            "code": dept_obj.code,
        }
    shop_val: Any = user.shop
    if shop_obj is not None:
        shop_val = {
            "_id": shop_obj.id,
            "id": shop_obj.id,
            "name": shop_obj.name,
            "code": shop_obj.code,
        }
    return {
        "_id": user.id,
        "id": user.id,
        "name": user.name,
        "login_id": user.login_id,
        "email": user.email,
        "phone": user.phone,
        "address": user.address,
        "role": user.role,
        "branch": branch_val,
        "department": dept_val,
        "shop": shop_val,
        "active": user.active,
        "deleted": user.deleted,
        "deletedAt": user.deletedAt.isoformat() if user.deletedAt else None,
        "createdAt": user.createdAt.isoformat() if user.createdAt else None,
        "updatedAt": user.updatedAt.isoformat() if user.updatedAt else None,
    }


async def enhance_users(db: AsyncSession, users: list[User]) -> list[dict[str, Any]]:
    branch_ids = {u.branch for u in users if u.branch}
    dept_ids = {u.department for u in users if u.department}
    shop_ids = {u.shop for u in users if u.shop}

    branch_map: dict[str, Branch] = {}
    if branch_ids:
        rows = (await db.execute(select(Branch).where(Branch.id.in_(list(branch_ids))))).scalars().all()
        branch_map = {b.id: b for b in rows}

    dept_map: dict[str, Department] = {}
    if dept_ids:
        rows = (await db.execute(select(Department).where(Department.id.in_(list(dept_ids))))).scalars().all()
        dept_map = {d.id: d for d in rows}

    shop_map: dict[str, Shop] = {}
    if shop_ids:
        rows = (await db.execute(select(Shop).where(Shop.id.in_(list(shop_ids))))).scalars().all()
        shop_map = {s.id: s for s in rows}

    return [
        serialize_user_doc(
            u,
            branch_map.get(u.branch) if u.branch else None,
            dept_map.get(u.department) if u.department else None,
            shop_map.get(u.shop) if u.shop else None,
        )
        for u in users
    ]


async def create_user(db: AsyncSession, data: dict[str, Any]) -> dict[str, Any]:
    role = data.get("role")
    if role == "shop_admin" and not data.get("shop"):
        raise HTTPException(status_code=400, detail="Shop is required for shop_admin role")

    raw_password = data.get("password") or "srm@123"
    if data.get("login_id"):
        login_id = data["login_id"]
    else:
        year = datetime.now(timezone.utc).strftime("%y")
        seq = await next_counter_value(db, f"user_srm_{year}")
        login_id = f"SRM{year}{seq:03d}"

    user = User(
        name=data["name"],
        login_id=login_id,
        email=data["email"],
        phone=data["phone"],
        address=data.get("address"),
        password=await hash_password_async(raw_password),
        role=role,
        branch=data.get("branch") or None,
        department=data.get("department") or None,
        shop=data.get("shop") or None,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return (await enhance_users(db, [user]))[0]


async def get_all_users(
    db: AsyncSession,
    *,
    caller_role: str | None,
    page: int = 1,
    limit: int = 10,
    full: bool = False,
    search: str | None = None,
    sort_by: str | None = None,
    order: str = "asc",
    role: str | None = None,
    branch: str | None = None,
    department: str | None = None,
    shop: str | None = None,
    active: bool | None = None,
    deleted: bool | None = None,
) -> tuple[list[dict[str, Any]], int]:
    is_super = caller_role == Role.SUPER_ADMIN.value
    filters: dict[str, Any] = {}

    if role:
        filters["role"] = role
    if branch:
        filters["branch"] = branch
    if department:
        filters["department"] = department
    if shop:
        filters["shop"] = shop

    if not is_super:
        filters["active"] = True
        filters["deleted"] = False
    else:
        if active is not None:
            filters["active"] = active
        if deleted is not None:
            filters["deleted"] = deleted

    users, total = await paginate_query(
        db,
        User,
        page=page,
        limit=limit,
        full=full,
        search=search,
        searchable_fields=("name", "email", "login_id", "phone"),
        filters=filters,
        sort_by=sort_by,
        order=order,
        default_sort="name",
        include_deleted=is_super and (deleted is not False),
    )
    return await enhance_users(db, users), total


async def get_user_by_id(db: AsyncSession, user_id: str) -> User | None:
    result = await db.execute(select(User).where(User.id == user_id))
    return result.scalar_one_or_none()


async def update_user(
    db: AsyncSession, user_id: str, data: dict[str, Any]
) -> dict[str, Any] | None:
    user = await get_user_by_id(db, user_id)
    if not user:
        return None

    if data.get("role") == "shop_admin" and not data.get("shop"):
        raise HTTPException(status_code=400, detail="Shop is required for shop_admin role")
    if "role" not in data and user.role == "shop_admin" and "shop" in data and not data.get("shop"):
        raise HTTPException(status_code=400, detail="Shop cannot be removed for shop_admin role")

    for key, value in data.items():
        if key == "password" and value:
            user.password = await hash_password_async(value)
        elif hasattr(user, key):
            setattr(user, key, value if value != "" else None)

    user.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(user)
    return (await enhance_users(db, [user]))[0]


async def remove_user(db: AsyncSession, user_id: str) -> dict[str, Any] | None:
    user = await get_user_by_id(db, user_id)
    if not user:
        return None
    user.active = False
    user.deleted = True
    user.deletedAt = datetime.now(timezone.utc)
    user.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(user)
    return (await enhance_users(db, [user]))[0]


async def retrieve_user(db: AsyncSession, user_id: str) -> dict[str, Any] | None:
    user = await get_user_by_id(db, user_id)
    if not user:
        return None
    user.active = True
    user.deleted = False
    user.deletedAt = None
    user.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(user)
    return (await enhance_users(db, [user]))[0]


async def set_user_active_status(
    db: AsyncSession, user_id: str, active: bool
) -> dict[str, Any] | None:
    user = await get_user_by_id(db, user_id)
    if not user:
        return None
    user.active = active
    if active:
        user.deleted = False
        user.deletedAt = None
    user.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(user)
    return (await enhance_users(db, [user]))[0]


async def erase_user(db: AsyncSession, user_id: str) -> User | None:
    user = await get_user_by_id(db, user_id)
    if not user:
        return None
    await db.delete(user)
    await db.commit()
    return user
