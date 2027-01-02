from datetime import datetime, timezone
from typing import Any
from fastapi import HTTPException
from sqlalchemy import asc, desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants.roles import Role
from app.core.utils.pagination import _escape_like
from app.modules.inventory_product.models import Inventory, InventoryProduct
from app.modules.product.models import Product


def serialize_inventory_product(
    ip: InventoryProduct,
    inv_obj: Inventory | None = None,
    prod_obj: Product | None = None,
) -> dict[str, Any]:
    inv_val: Any = ip.inventory
    if inv_obj is not None:
        inv_val = {"_id": inv_obj.id, "id": inv_obj.id, "name": inv_obj.name}
    prod_val: Any = ip.product
    if prod_obj is not None:
        prod_val = {
            "_id": prod_obj.id,
            "id": prod_obj.id,
            "name": prod_obj.name,
            "code": prod_obj.code,
            "variants": prod_obj.variants or [],
        }
    return {
        "_id": ip.id,
        "id": ip.id,
        "quantity": float(ip.quantity or 0),
        "price": float(ip.price or 0),
        "active": ip.active,
        "deleted": ip.deleted,
        "deletedAt": ip.deletedAt.isoformat() if ip.deletedAt else None,
        "inventory": inv_val,
        "product": prod_val,
        "variant": ip.variant,
        "createdAt": ip.createdAt.isoformat() if ip.createdAt else None,
        "updatedAt": ip.updatedAt.isoformat() if ip.updatedAt else None,
    }


async def enhance_inventory_products(
    db: AsyncSession, items: list[InventoryProduct]
) -> list[dict[str, Any]]:
    inv_ids = {i.inventory for i in items if i.inventory}
    prod_ids = {i.product for i in items if i.product}

    inv_map: dict[str, Inventory] = {}
    if inv_ids:
        rows = (await db.execute(select(Inventory).where(Inventory.id.in_(list(inv_ids))))).scalars().all()
        inv_map = {r.id: r for r in rows}

    prod_map: dict[str, Product] = {}
    if prod_ids:
        rows = (await db.execute(select(Product).where(Product.id.in_(list(prod_ids))))).scalars().all()
        prod_map = {r.id: r for r in rows}

    return [
        serialize_inventory_product(
            i,
            inv_map.get(i.inventory) if i.inventory else None,
            prod_map.get(i.product) if i.product else None,
        )
        for i in items
    ]


async def _default_inventory_id(db: AsyncSession) -> str:
    row = (
        await db.execute(select(Inventory).where(Inventory.deleted.is_(False)).limit(1))
    ).scalar_one_or_none()
    if row:
        return row.id
    inv = Inventory(name="Main Central Store")
    db.add(inv)
    await db.commit()
    await db.refresh(inv)
    return inv.id


async def create_inventory_product(db: AsyncSession, data: dict[str, Any]) -> dict[str, Any]:
    inv_id = data.get("inventory") or await _default_inventory_id(db)
    variant = data.get("variant") or None
    dup_conds = [
        InventoryProduct.inventory == inv_id,
        InventoryProduct.product == data["product"],
        InventoryProduct.deleted.is_(False),
    ]
    if variant is None:
        dup_conds.append(InventoryProduct.variant.is_(None))
    else:
        dup_conds.append(InventoryProduct.variant == variant)
    existing = (await db.execute(select(InventoryProduct.id).where(*dup_conds).limit(1))).scalar_one_or_none()
    if existing:
        raise HTTPException(
            status_code=409,
            detail={"message": "Inventory product with this variant already exists", "code": "DUPLICATE_KEY"},
        )
    ip = InventoryProduct(
        inventory=inv_id,
        product=data["product"],
        variant=variant,
        quantity=float(data.get("quantity", 0)),
        price=float(data.get("price", 0)),
    )
    db.add(ip)
    await db.commit()
    await db.refresh(ip)
    return (await enhance_inventory_products(db, [ip]))[0]


async def get_all_inventory_products(
    db: AsyncSession,
    *,
    role: str | None,
    page: int = 1,
    limit: int = 10,
    full: bool = False,
    search: str | None = None,
    sort_by: str | None = None,
    order: str = "desc",
    inventory: str | None = None,
    product: str | None = None,
    active: bool | None = None,
) -> tuple[list[dict[str, Any]], int]:
    is_privileged = role in (Role.SUPER_ADMIN.value, Role.STAFF.value, Role.SHOP_ADMIN.value)
    stmt = select(InventoryProduct)
    count_stmt = select(func.count()).select_from(InventoryProduct)
    conditions = [InventoryProduct.deleted.is_(False)]

    if inventory:
        conditions.append(InventoryProduct.inventory == inventory)
    if product:
        conditions.append(InventoryProduct.product == product)
    if not is_privileged:
        conditions.append(InventoryProduct.active.is_(True))
    elif active is not None:
        conditions.append(InventoryProduct.active.is_(active))

    if search:
        cleaned = search.strip()
        if cleaned:
            term = f"%{_escape_like(cleaned)}%"
            matched_prod_ids = (
                await db.execute(select(Product.id).where(Product.name.ilike(term, escape="\\")))
            ).scalars().all()
            conditions.append(InventoryProduct.product.in_(list(matched_prod_ids) or ["__NONE__"]))

    stmt = stmt.where(*conditions)
    count_stmt = count_stmt.where(*conditions)
    total = (await db.execute(count_stmt)).scalar() or 0

    allowed_sort = {
        "quantity": InventoryProduct.quantity,
        "price": InventoryProduct.price,
        "active": InventoryProduct.active,
        "createdAt": InventoryProduct.createdAt,
        "updatedAt": InventoryProduct.updatedAt,
    }
    sort_col = allowed_sort.get(sort_by or "", InventoryProduct.createdAt)
    stmt = stmt.order_by(asc(sort_col) if str(order).lower() == "asc" else desc(sort_col))
    if full:
        stmt = stmt.limit(5000)
    else:
        stmt = stmt.offset((max(1, page) - 1) * max(1, min(limit, 200))).limit(max(1, min(limit, 200)))

    items = list((await db.execute(stmt)).scalars().all())
    return await enhance_inventory_products(db, items), total


async def get_inventory_product_by_id(db: AsyncSession, ip_id: str) -> InventoryProduct | None:
    return (
        await db.execute(select(InventoryProduct).where(InventoryProduct.id == ip_id))
    ).scalar_one_or_none()


async def update_inventory_product(
    db: AsyncSession, ip_id: str, data: dict[str, Any]
) -> dict[str, Any] | None:
    ip = await get_inventory_product_by_id(db, ip_id)
    if not ip:
        return None
    for k, v in data.items():
        if v is not None and hasattr(ip, k):
            setattr(ip, k, v)
    ip.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(ip)
    return (await enhance_inventory_products(db, [ip]))[0]


async def remove_inventory_product(db: AsyncSession, ip_id: str) -> dict[str, Any] | None:
    ip = await get_inventory_product_by_id(db, ip_id)
    if not ip:
        return None
    ip.active = False
    ip.deleted = True
    ip.deletedAt = datetime.now(timezone.utc)
    ip.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(ip)
    return (await enhance_inventory_products(db, [ip]))[0]


async def retrieve_inventory_product(db: AsyncSession, ip_id: str) -> dict[str, Any] | None:
    ip = await get_inventory_product_by_id(db, ip_id)
    if not ip:
        return None
    ip.active = True
    ip.deleted = False
    ip.deletedAt = None
    ip.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(ip)
    return (await enhance_inventory_products(db, [ip]))[0]


async def set_inventory_product_active_status(
    db: AsyncSession, ip_id: str, active: bool
) -> dict[str, Any] | None:
    ip = await get_inventory_product_by_id(db, ip_id)
    if not ip:
        return None
    ip.active = active
    if active:
        ip.deleted = False
        ip.deletedAt = None
    ip.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(ip)
    return (await enhance_inventory_products(db, [ip]))[0]


async def erase_inventory_product(db: AsyncSession, ip_id: str) -> InventoryProduct | None:
    ip = await get_inventory_product_by_id(db, ip_id)
    if not ip:
        return None
    await db.delete(ip)
    await db.commit()
    return ip
