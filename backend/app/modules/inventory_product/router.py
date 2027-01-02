from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.database import get_db
from app.core.constants.roles import Role
from app.core.dependencies.access import require_roles
from app.core.dependencies.auth import get_current_user
from app.core.utils.response import send_created, send_paginated, send_success
from app.modules.inventory_product import schemas, service

router = APIRouter(prefix="/api/v1/inventory-products", tags=["Inventory Products"])


@router.post("")
async def create_inventory_product(
    payload: schemas.InventoryProductCreate,
    _user: dict = Depends(require_roles(Role.STAFF)),
    db: AsyncSession = Depends(get_db),
):
    created = await service.create_inventory_product(db, payload.model_dump())
    return send_created("InventoryProduct", created)


@router.get("")
async def get_all_inventory_products(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=200),
    full: bool = Query(False),
    search: str | None = None,
    sortBy: str | None = None,
    order: str = "desc",
    inventory: str | None = None,
    product: str | None = None,
    active: bool | None = None,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    items, total = await service.get_all_inventory_products(
        db, role=user.get("role"), page=page, limit=limit, full=full,
        search=search, sort_by=sortBy, order=order,
        inventory=inventory, product=product, active=active,
    )
    return send_paginated(
        "inventoryProduct",
        items,
        total=total,
        page=1 if full else page,
        limit=max(total, 1) if full else limit,
    )


@router.get("/{ip_id}")
async def get_inventory_product_by_id(
    ip_id: str,
    _user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    ip = await service.get_inventory_product_by_id(db, ip_id)
    if not ip:
        raise HTTPException(status_code=404, detail="inventoryProduct not found")
    return send_success(
        "inventoryProduct fetched successfully",
        (await service.enhance_inventory_products(db, [ip]))[0],
    )


@router.put("/{ip_id}")
async def update_inventory_product(
    ip_id: str,
    payload: schemas.InventoryProductUpdate,
    _user: dict = Depends(require_roles(Role.STAFF)),
    db: AsyncSession = Depends(get_db),
):
    updated = await service.update_inventory_product(db, ip_id, payload.model_dump(exclude_unset=True))
    if not updated:
        raise HTTPException(status_code=404, detail="inventoryProduct not found")
    return send_success("inventoryProduct updated successfully", updated)


@router.delete("/{ip_id}")
async def delete_inventory_product(
    ip_id: str,
    _user: dict = Depends(require_roles(Role.STAFF)),
    db: AsyncSession = Depends(get_db),
):
    removed = await service.remove_inventory_product(db, ip_id)
    if not removed:
        raise HTTPException(status_code=404, detail="inventoryProduct not found")
    return send_success("inventoryProduct deleted successfully", removed)


@router.patch("/{ip_id}/active-status")
async def set_inventory_product_active_status(
    ip_id: str,
    payload: schemas.InventoryProductActiveStatus,
    _user: dict = Depends(require_roles(Role.STAFF)),
    db: AsyncSession = Depends(get_db),
):
    updated = await service.set_inventory_product_active_status(db, ip_id, payload.active)
    if not updated:
        raise HTTPException(status_code=404, detail="inventoryProduct not found")
    return send_success("inventoryProduct status updated successfully", updated)


@router.put("/{ip_id}/retrieve")
async def retrieve_inventory_product(
    ip_id: str,
    _user: dict = Depends(require_roles(Role.STAFF)),
    db: AsyncSession = Depends(get_db),
):
    retrieved = await service.retrieve_inventory_product(db, ip_id)
    if not retrieved:
        raise HTTPException(status_code=404, detail="inventoryProduct not found")
    return send_success("inventoryProduct retrieved successfully", retrieved)


@router.delete("/{ip_id}/erase")
async def erase_inventory_product(
    ip_id: str,
    _user: dict = Depends(require_roles(Role.STAFF)),
    db: AsyncSession = Depends(get_db),
):
    erased = await service.erase_inventory_product(db, ip_id)
    if not erased:
        raise HTTPException(status_code=404, detail="inventoryProduct not found")
    return send_success("inventoryProduct deleted successfully", None)
