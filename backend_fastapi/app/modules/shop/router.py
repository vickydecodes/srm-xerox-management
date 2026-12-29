from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.database import get_db
from app.core.constants.roles import Role
from app.core.dependencies.access import require_roles
from app.core.dependencies.auth import get_current_user
from app.core.utils.response import send_created, send_paginated, send_success
from app.modules.shop import schemas, service

router = APIRouter(prefix="/api/v1/shops", tags=["Shops"])


@router.post("")
async def create_shop(
    payload: schemas.ShopCreate,
    user: dict = Depends(require_roles(Role.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    created_by = str(user.get("id") or user.get("_id") or "")
    shop = await service.create_shop(
        db,
        name=payload.name,
        phone=payload.phone,
        email=payload.email,
        code=payload.code,
        created_by=created_by,
    )
    return send_created("Shop", service.serialize_shop(shop))


@router.get("")
async def get_all_shops(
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
    items, total = await service.get_all_shops(
        db,
        role=user.get("role"),
        page=page,
        limit=limit,
        full=full,
        search=search,
        sort_by=sortBy,
        order=order,
        active=active,
        deleted=deleted,
    )
    return send_paginated(
        "shop",
        items,
        total=total,
        page=1 if full else page,
        limit=max(total, 1) if full else limit,
    )


@router.get("/{shop_id}")
async def get_shop_by_id(
    shop_id: str,
    _user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    shop = await service.get_shop_by_id(db, shop_id)
    if not shop:
        raise HTTPException(status_code=404, detail="shop not found")
    return send_success("shop fetched successfully", service.serialize_shop(shop))


@router.put("/{shop_id}")
async def update_shop(
    shop_id: str,
    payload: schemas.ShopUpdate,
    _user: dict = Depends(require_roles(Role.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    shop = await service.update_shop(db, shop_id, payload.model_dump(exclude_unset=True))
    if not shop:
        raise HTTPException(status_code=404, detail="shop not found")
    return send_success("shop updated successfully", service.serialize_shop(shop))


@router.delete("/{shop_id}")
async def delete_shop(
    shop_id: str,
    _user: dict = Depends(require_roles(Role.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    shop = await service.remove_shop(db, shop_id)
    if not shop:
        raise HTTPException(status_code=404, detail="shop not found")
    return send_success("shop deleted successfully", service.serialize_shop(shop))


@router.patch("/{shop_id}/active-status")
async def set_shop_active_status(
    shop_id: str,
    payload: schemas.ShopActiveStatus,
    _user: dict = Depends(require_roles(Role.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    shop = await service.set_shop_active_status(db, shop_id, payload.active)
    if not shop:
        raise HTTPException(status_code=404, detail="shop not found")
    return send_success("shop status updated successfully", service.serialize_shop(shop))


@router.put("/{shop_id}/retrieve")
async def retrieve_shop(
    shop_id: str,
    _user: dict = Depends(require_roles(Role.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    shop = await service.retrieve_shop(db, shop_id)
    if not shop:
        raise HTTPException(status_code=404, detail="shop not found")
    return send_success("shop retrieved successfully", service.serialize_shop(shop))


@router.delete("/{shop_id}/erase")
async def erase_shop(
    shop_id: str,
    _user: dict = Depends(require_roles(Role.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    shop = await service.erase_shop(db, shop_id)
    if not shop:
        raise HTTPException(status_code=404, detail="shop not found")
    return send_success("shop deleted successfully", None)
