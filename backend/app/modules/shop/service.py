import uuid
from datetime import datetime, timezone
from typing import Any
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants.roles import Role
from app.core.utils.counter import next_counter_code
from app.core.utils.lookups import fetch_user_map
from app.core.utils.pagination import paginate_query
from app.modules.shop.models import Shop
from app.modules.user.models import User


def serialize_shop(shop: Shop, creator_obj: User | None = None) -> dict[str, Any]:
    created_by_val: Any = shop.createdBy
    if isinstance(creator_obj, dict):
        created_by_val = creator_obj
    elif creator_obj is not None:
        created_by_val = {
            "_id": creator_obj.id,
            "id": creator_obj.id,
            "name": creator_obj.name,
            "email": creator_obj.email,
            "role": creator_obj.role,
        }
    return {
        "_id": shop.id,
        "id": shop.id,
        "code": shop.code,
        "name": shop.name,
        "phone": shop.phone,
        "email": shop.email,
        "createdBy": created_by_val,
        "active": shop.active,
        "deleted": shop.deleted,
        "deletedAt": shop.deletedAt.isoformat() if shop.deletedAt else None,
        "createdAt": shop.createdAt.isoformat() if shop.createdAt else None,
        "updatedAt": shop.updatedAt.isoformat() if shop.updatedAt else None,
    }


async def _attach_creators(db: AsyncSession, shops: list[Shop]) -> list[dict[str, Any]]:
    user_ids = {s.createdBy for s in shops if s.createdBy}
    user_map = await fetch_user_map(db, user_ids, include_shop=False)
    return [serialize_shop(s, user_map.get(s.createdBy) if s.createdBy else None) for s in shops]


async def create_shop(
    db: AsyncSession,
    *,
    name: str,
    phone: str,
    created_by: str,
    email: str | None = None,
    code: str | None = None,
) -> Shop:
    final_code = code or await next_counter_code(db, "shop", "SHOP-", pad=3)
    shop = Shop(
        code=final_code,
        name=name,
        phone=phone,
        email=email,
        createdBy=created_by,
    )
    db.add(shop)
    await db.commit()
    await db.refresh(shop)
    return shop


async def get_all_shops(
    db: AsyncSession,
    *,
    role: str | None,
    page: int = 1,
    limit: int = 10,
    full: bool = False,
    search: str | None = None,
    sort_by: str | None = None,
    order: str = "asc",
    active: bool | None = None,
    deleted: bool | None = None,
) -> tuple[list[dict[str, Any]], int]:
    is_super = role == Role.SUPER_ADMIN.value
    filters: dict[str, Any] = {}

    if not is_super:
        filters["active"] = True
        filters["deleted"] = False
    else:
        if active is not None:
            filters["active"] = active
        if deleted is not None:
            filters["deleted"] = deleted

    shops, total = await paginate_query(
        db,
        Shop,
        page=page,
        limit=limit,
        full=full,
        search=search,
        searchable_fields=("name", "code", "phone", "email"),
        filters=filters,
        sort_by=sort_by,
        order=order,
        default_sort="name",
        include_deleted=is_super and (deleted is not False),
    )
    return await _attach_creators(db, shops), total


async def get_shop_by_id(db: AsyncSession, shop_id: str) -> Shop | None:
    result = await db.execute(select(Shop).where(Shop.id == shop_id))
    return result.scalar_one_or_none()


async def update_shop(
    db: AsyncSession, shop_id: str, data: dict[str, Any]
) -> Shop | None:
    shop = await get_shop_by_id(db, shop_id)
    if not shop:
        return None
    for key, value in data.items():
        if value is not None and hasattr(shop, key):
            setattr(shop, key, value)
    shop.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(shop)
    return shop


async def remove_shop(db: AsyncSession, shop_id: str) -> Shop | None:
    shop = await get_shop_by_id(db, shop_id)
    if not shop:
        return None
    shop.active = False
    shop.deleted = True
    shop.deletedAt = datetime.now(timezone.utc)
    shop.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(shop)
    return shop


async def retrieve_shop(db: AsyncSession, shop_id: str) -> Shop | None:
    shop = await get_shop_by_id(db, shop_id)
    if not shop:
        return None
    shop.active = True
    shop.deleted = False
    shop.deletedAt = None
    shop.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(shop)
    return shop


async def set_shop_active_status(
    db: AsyncSession, shop_id: str, active: bool
) -> Shop | None:
    shop = await get_shop_by_id(db, shop_id)
    if not shop:
        return None
    shop.active = active
    if active:
        shop.deleted = False
        shop.deletedAt = None
    shop.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(shop)
    return shop


async def erase_shop(db: AsyncSession, shop_id: str) -> Shop | None:
    shop = await get_shop_by_id(db, shop_id)
    if not shop:
        return None
    await db.delete(shop)
    await db.commit()
    return shop
