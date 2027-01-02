from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.database import get_db
from app.core.constants.roles import Role
from app.core.dependencies.access import require_roles
from app.core.dependencies.auth import get_current_user
from app.core.utils.response import send_created, send_paginated, send_success
from app.modules.product import schemas, service

router = APIRouter(prefix="/api/v1/products", tags=["Products"])


@router.post("")
async def create_product(
    payload: schemas.ProductCreate,
    _user: dict = Depends(require_roles(Role.STAFF)),
    db: AsyncSession = Depends(get_db),
):
    p = await service.create_product(db, payload.model_dump())
    return send_created("Product", service.serialize_product(p))


@router.get("")
async def get_all_products(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=200),
    full: bool = Query(False),
    search: str | None = None,
    sortBy: str | None = None,
    order: str = "asc",
    active: bool | None = None,
    deleted: bool | None = None,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    items, total = await service.get_all_products(
        db, role=user.get("role"), page=page, limit=limit, full=full,
        search=search, sort_by=sortBy, order=order, active=active, deleted=deleted,
    )
    return send_paginated(
        "product",
        [service.serialize_product(i) for i in items],
        total=total,
        page=1 if full else page,
        limit=max(total, 1) if full else limit,
    )


@router.get("/{product_id}")
async def get_product_by_id(
    product_id: str,
    _user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    p = await service.get_product_by_id(db, product_id)
    if not p:
        raise HTTPException(status_code=404, detail="product not found")
    return send_success("product fetched successfully", service.serialize_product(p))


@router.put("/{product_id}")
async def update_product(
    product_id: str,
    payload: schemas.ProductUpdate,
    _user: dict = Depends(require_roles(Role.STAFF)),
    db: AsyncSession = Depends(get_db),
):
    p = await service.update_product(db, product_id, payload.model_dump(exclude_unset=True))
    if not p:
        raise HTTPException(status_code=404, detail="product not found")
    return send_success("product updated successfully", service.serialize_product(p))


@router.delete("/{product_id}")
async def delete_product(
    product_id: str,
    _user: dict = Depends(require_roles(Role.STAFF)),
    db: AsyncSession = Depends(get_db),
):
    p = await service.remove_product(db, product_id)
    if not p:
        raise HTTPException(status_code=404, detail="product not found")
    return send_success("product deleted successfully", service.serialize_product(p))


@router.patch("/{product_id}/active-status")
async def set_product_active_status(
    product_id: str,
    payload: schemas.ProductActiveStatus,
    _user: dict = Depends(require_roles(Role.STAFF)),
    db: AsyncSession = Depends(get_db),
):
    p = await service.set_product_active_status(db, product_id, payload.active)
    if not p:
        raise HTTPException(status_code=404, detail="product not found")
    return send_success("product status updated successfully", service.serialize_product(p))


@router.put("/{product_id}/retrieve")
async def retrieve_product(
    product_id: str,
    _user: dict = Depends(require_roles(Role.STAFF)),
    db: AsyncSession = Depends(get_db),
):
    p = await service.retrieve_product(db, product_id)
    if not p:
        raise HTTPException(status_code=404, detail="product not found")
    return send_success("product retrieved successfully", service.serialize_product(p))


@router.delete("/{product_id}/erase")
async def erase_product(
    product_id: str,
    _user: dict = Depends(require_roles(Role.STAFF)),
    db: AsyncSession = Depends(get_db),
):
    p = await service.erase_product(db, product_id)
    if not p:
        raise HTTPException(status_code=404, detail="product not found")
    return send_success("product deleted successfully", None)
