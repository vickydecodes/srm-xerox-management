from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.database import get_db
from app.core.constants.roles import Role
from app.core.dependencies.access import require_roles
from app.core.dependencies.auth import get_current_user
from app.core.utils.response import send_created, send_paginated, send_success
from app.modules.service import schemas, service

router = APIRouter(prefix="/api/v1/services", tags=["Services"])


@router.post("")
async def create_service(
    payload: schemas.ServiceCreate,
    _user: dict = Depends(require_roles(Role.STAFF)),
    db: AsyncSession = Depends(get_db),
):
    s = await service.create_service(db, payload.model_dump())
    return send_created("Service", service.serialize_service(s))


@router.get("")
async def get_all_services(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=200),
    full: bool = Query(False),
    search: str | None = None,
    sortBy: str | None = None,
    order: str = "asc",
    unit: str | None = None,
    isWorkOrder: bool | None = None,
    is_work_order: bool | None = None,
    active: bool | None = None,
    deleted: bool | None = None,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    effective_work_order = isWorkOrder if isWorkOrder is not None else is_work_order
    items, total = await service.get_all_services(
        db, role=user.get("role"), page=page, limit=limit, full=full,
        search=search, sort_by=sortBy, order=order,
        unit=unit, is_work_order=effective_work_order, active=active, deleted=deleted,
    )
    return send_paginated(
        "service",
        [service.serialize_service(i) for i in items],
        total=total,
        page=1 if full else page,
        limit=max(total, 1) if full else limit,
    )


@router.get("/{service_id}")
async def get_service_by_id(
    service_id: str,
    _user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    s = await service.get_service_by_id(db, service_id)
    if not s:
        raise HTTPException(status_code=404, detail="service not found")
    return send_success("service fetched successfully", service.serialize_service(s))


@router.put("/{service_id}")
async def update_service(
    service_id: str,
    payload: schemas.ServiceUpdate,
    _user: dict = Depends(require_roles(Role.STAFF)),
    db: AsyncSession = Depends(get_db),
):
    s = await service.update_service(db, service_id, payload.model_dump(exclude_unset=True))
    if not s:
        raise HTTPException(status_code=404, detail="service not found")
    return send_success("service updated successfully", service.serialize_service(s))


@router.delete("/{service_id}")
async def delete_service(
    service_id: str,
    _user: dict = Depends(require_roles(Role.STAFF)),
    db: AsyncSession = Depends(get_db),
):
    s = await service.remove_service(db, service_id)
    if not s:
        raise HTTPException(status_code=404, detail="service not found")
    return send_success("service deleted successfully", service.serialize_service(s))


@router.patch("/{service_id}/active-status")
async def set_service_active_status(
    service_id: str,
    payload: schemas.ServiceActiveStatus,
    _user: dict = Depends(require_roles(Role.STAFF)),
    db: AsyncSession = Depends(get_db),
):
    s = await service.set_service_active_status(db, service_id, payload.active)
    if not s:
        raise HTTPException(status_code=404, detail="service not found")
    return send_success("service status updated successfully", service.serialize_service(s))


@router.put("/{service_id}/retrieve")
async def retrieve_service(
    service_id: str,
    _user: dict = Depends(require_roles(Role.STAFF)),
    db: AsyncSession = Depends(get_db),
):
    s = await service.retrieve_service(db, service_id)
    if not s:
        raise HTTPException(status_code=404, detail="service not found")
    return send_success("service retrieved successfully", service.serialize_service(s))


@router.delete("/{service_id}/erase")
async def erase_service(
    service_id: str,
    _user: dict = Depends(require_roles(Role.STAFF)),
    db: AsyncSession = Depends(get_db),
):
    s = await service.erase_service(db, service_id)
    if not s:
        raise HTTPException(status_code=404, detail="service not found")
    return send_success("service deleted successfully", None)
