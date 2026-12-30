import uuid
from datetime import datetime, timezone
from typing import Any
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants.roles import Role
from app.core.utils.counter import next_counter_code
from app.core.utils.pagination import paginate_query
from app.modules.product.models import Product


def serialize_product(p: Product) -> dict[str, Any]:
    return {
        "_id": p.id,
        "id": p.id,
        "code": p.code,
        "name": p.name,
        "description": p.description,
        "attributes": p.attributes or {},
        "variants": p.variants or [],
        "active": p.active,
        "deleted": p.deleted,
        "deletedAt": p.deletedAt.isoformat() if p.deletedAt else None,
        "createdAt": p.createdAt.isoformat() if p.createdAt else None,
        "updatedAt": p.updatedAt.isoformat() if p.updatedAt else None,
    }


async def create_product(db: AsyncSession, data: dict[str, Any]) -> Product:
    code = data.get("code") or await next_counter_code(db, "product", "P-", pad=3)
    product = Product(
        code=code,
        name=data["name"],
        description=data.get("description"),
        attributes=data.get("attributes") or {},
        variants=data.get("variants") or [],
    )
    db.add(product)
    await db.commit()
    await db.refresh(product)
    return product


async def get_all_products(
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
) -> tuple[list[Product], int]:
    is_privileged = role in (Role.SUPER_ADMIN.value, Role.STAFF.value)
    filters: dict[str, Any] = {}
    if not is_privileged:
        filters["active"] = True
        filters["deleted"] = False
    else:
        if active is not None:
            filters["active"] = active
        if deleted is not None:
            filters["deleted"] = deleted

    return await paginate_query(
        db,
        Product,
        page=page,
        limit=limit,
        full=full,
        search=search,
        searchable_fields=("name", "code"),
        filters=filters,
        sort_by=sort_by,
        order=order,
        default_sort="name",
        include_deleted=is_privileged and (deleted is not False),
    )


async def get_product_by_id(db: AsyncSession, product_id: str) -> Product | None:
    return (await db.execute(select(Product).where(Product.id == product_id))).scalar_one_or_none()


async def update_product(db: AsyncSession, product_id: str, data: dict[str, Any]) -> Product | None:
    p = await get_product_by_id(db, product_id)
    if not p:
        return None
    for k, v in data.items():
        if v is not None and hasattr(p, k):
            setattr(p, k, v)
    p.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(p)
    return p


async def remove_product(db: AsyncSession, product_id: str) -> Product | None:
    p = await get_product_by_id(db, product_id)
    if not p:
        return None
    p.active = False
    p.deleted = True
    p.deletedAt = datetime.now(timezone.utc)
    p.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(p)
    return p


async def retrieve_product(db: AsyncSession, product_id: str) -> Product | None:
    p = await get_product_by_id(db, product_id)
    if not p:
        return None
    p.active = True
    p.deleted = False
    p.deletedAt = None
    p.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(p)
    return p


async def set_product_active_status(db: AsyncSession, product_id: str, active: bool) -> Product | None:
    p = await get_product_by_id(db, product_id)
    if not p:
        return None
    p.active = active
    if active:
        p.deleted = False
        p.deletedAt = None
    p.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(p)
    return p


async def erase_product(db: AsyncSession, product_id: str) -> Product | None:
    p = await get_product_by_id(db, product_id)
    if not p:
        return None
    await db.delete(p)
    await db.commit()
    return p
