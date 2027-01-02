import uuid
from itertools import product as cartesian_product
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


def _expand_attributes_and_variants(
    code: str,
    attributes: dict[str, Any] | None,
    variants: list[dict[str, Any]] | None,
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    """Match legacy product.model.ts: store attribute map in `attributes` and
    expand Cartesian combinations into `variants` with `{sku, attributes}`."""
    attr_map: dict[str, Any] = dict(attributes or {})
    raw_variants = list(variants or [])

    # If frontend sent `variants` as `[{color: ["black", "white"]}]` (without `sku`/`attributes` keys),
    # treat it as the attribute map to expand.
    if (
        not attr_map
        and len(raw_variants) == 1
        and isinstance(raw_variants[0], dict)
        and "sku" not in raw_variants[0]
        and "attributes" not in raw_variants[0]
        and any(isinstance(val, list) for val in raw_variants[0].values())
    ):
        attr_map = {k: v for k, v in raw_variants[0].items() if k and v}
        raw_variants = []

    if attr_map and not raw_variants:
        keys = sorted(attr_map.keys())
        value_lists = [
            [str(x).strip() for x in (v if isinstance(v, list) else [v]) if str(x).strip()]
            for v in (attr_map[k] for k in keys)
        ]
        if all(value_lists):
            expanded = []
            for combo in cartesian_product(*value_lists):
                combo_attrs = dict(zip(keys, combo))
                sku = "-".join([code, *(val.upper() for val in combo)])
                expanded.append({"sku": sku, "attributes": combo_attrs})
            return attr_map, expanded

    return attr_map, raw_variants


async def create_product(db: AsyncSession, data: dict[str, Any]) -> Product:
    code = data.get("code") or await next_counter_code(db, "product", "P-", pad=3)
    attrs, variants = _expand_attributes_and_variants(
        code, data.get("attributes"), data.get("variants")
    )
    product = Product(
        code=code,
        name=data["name"],
        description=data.get("description"),
        attributes=attrs,
        variants=variants,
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
