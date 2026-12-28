import math
from typing import Any
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.inventory_product.models import InventoryProduct
from app.modules.product.models import Product
from app.modules.service.models import Service
from app.modules.service.service import _normalize_sizes


async def search_products(
    db: AsyncSession,
    *,
    query: str = "",
    order_type: str | None = None,
    is_work_order: bool | None = None,
) -> list[dict[str, Any]]:
    clean = (query or "").strip().lower()
    is_service_kw = clean in ("service", "services")
    is_product_kw = clean in ("product", "products")

    is_work_order_filter = order_type == "WORK_ORDER" or is_work_order is True
    is_xerox_order_filter = order_type == "XEROX_ORDER" or is_work_order is False

    query_products = (not is_service_kw) and (not is_work_order_filter)
    query_services = not is_product_kw

    results: list[dict[str, Any]] = []

    if query_products:
        prod_conds = [Product.deleted.is_(False)]
        if not is_product_kw and clean:
            prod_conds.append(Product.name.ilike(f"%{clean}%"))
        matched_prods = (await db.execute(select(Product).where(*prod_conds))).scalars().all()
        prod_map = {p.id: p for p in matched_prods}

        if prod_map:
            ips = (
                await db.execute(
                    select(InventoryProduct).where(
                        InventoryProduct.deleted.is_(False),
                        InventoryProduct.active.is_(True),
                        InventoryProduct.product.in_(list(prod_map.keys())),
                    )
                )
            ).scalars().all()
            for ip in ips:
                p = prod_map.get(ip.product)
                if not p:
                    continue
                results.append(
                    {
                        "_id": ip.id,
                        "type": "InventoryProduct",
                        "name": p.name,
                        "price": float(ip.price or 0),
                        "variant": ip.variant,
                        "quantity": float(ip.quantity or 0),
                        "inventory": ip.inventory,
                        "code": p.code,
                    }
                )

    if query_services:
        svc_conds = [Service.deleted.is_(False), Service.active.is_(True)]
        if not is_service_kw and clean:
            svc_conds.append(Service.name.ilike(f"%{clean}%"))
        if is_work_order_filter:
            svc_conds.append(Service.isWorkOrder.is_(True))
        elif is_xerox_order_filter:
            svc_conds.append(Service.isWorkOrder.is_(False))

        svcs = (await db.execute(select(Service).where(*svc_conds).order_by(Service.name))).scalars().all()

        for s in svcs:
            computed_qty: int | None = None
            if isinstance(s.materials, list) and len(s.materials) > 0:
                limits: list[int] = []
                for m in s.materials:
                    raw_id = m.get("product") if isinstance(m, dict) else None
                    if isinstance(raw_id, dict):
                        raw_id = raw_id.get("_id") or raw_id.get("id")
                    if not raw_id:
                        continue
                    ip_row = (
                        await db.execute(
                            select(InventoryProduct.quantity).where(
                                InventoryProduct.deleted.is_(False),
                                or_(
                                    InventoryProduct.id == str(raw_id),
                                    InventoryProduct.product == str(raw_id),
                                ),
                            ).limit(1)
                        )
                    ).scalar_one_or_none()
                    per_unit = float(m.get("quantity", 1) or 1) if isinstance(m, dict) else 1.0
                    avail = float(ip_row or 0)
                    limits.append(math.floor(avail / per_unit))
                if limits:
                    computed_qty = min(limits)

            results.append(
                {
                    "_id": s.id,
                    "type": "Service",
                    "name": s.name,
                    "price": float(s.price or 0),
                    "variant": None,
                    "quantity": computed_qty,
                    "inventory": None,
                    "code": s.code,
                    "isWorkOrder": s.isWorkOrder,
                    "isCustomSize": s.isCustomSize,
                    "sizes": _normalize_sizes(s.sizes, float(s.price or 0)),
                }
            )

    return results
