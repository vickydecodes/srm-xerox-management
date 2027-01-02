import uuid
from datetime import datetime, timezone
from typing import Any
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants.roles import Role
from app.core.utils.counter import next_counter_code
from app.core.utils.pagination import paginate_query
from app.modules.service.models import Service


def _normalize_sizes(raw_sizes: Any, default_price: float) -> list[dict[str, Any]]:
    if not isinstance(raw_sizes, list):
        return []
    out = []
    for sz in raw_sizes:
        if isinstance(sz, str):
            out.append({"size": sz, "price": float(default_price or 0)})
        elif isinstance(sz, dict):
            out.append({"size": str(sz.get("size", "")), "price": float(sz.get("price", 0))})
    return out


def serialize_service(s: Service) -> dict[str, Any]:
    return {
        "_id": s.id,
        "id": s.id,
        "code": s.code,
        "name": s.name,
        "description": s.description,
        "unit": s.unit,
        "price": float(s.price or 0),
        "materials": s.materials or [],
        "isWorkOrder": s.isWorkOrder,
        "isCustomSize": s.isCustomSize,
        "sizes": _normalize_sizes(s.sizes, float(s.price or 0)),
        "active": s.active,
        "deleted": s.deleted,
        "deletedAt": s.deletedAt.isoformat() if s.deletedAt else None,
        "createdAt": s.createdAt.isoformat() if s.createdAt else None,
        "updatedAt": s.updatedAt.isoformat() if s.updatedAt else None,
    }


async def create_service(db: AsyncSession, data: dict[str, Any]) -> Service:
    code = data.get("code") or await next_counter_code(db, "service", "S-", pad=3)
    materials = [
        m.model_dump() if hasattr(m, "model_dump") else m
        for m in (data.get("materials") or [])
    ]
    svc = Service(
        code=code,
        name=data["name"],
        description=data.get("description"),
        unit=data["unit"],
        price=float(data.get("price", 0)),
        materials=materials,
        isWorkOrder=bool(data.get("isWorkOrder", False)),
        isCustomSize=bool(data.get("isCustomSize", False)),
        sizes=_normalize_sizes(data.get("sizes") or [], float(data.get("price", 0))),
    )
    db.add(svc)
    await db.commit()
    await db.refresh(svc)
    return svc


async def get_all_services(
    db: AsyncSession,
    *,
    role: str | None,
    page: int = 1,
    limit: int = 10,
    full: bool = False,
    search: str | None = None,
    sort_by: str | None = None,
    order: str = "asc",
    unit: str | None = None,
    is_work_order: bool | None = None,
    active: bool | None = None,
    deleted: bool | None = None,
) -> tuple[list[Service], int]:
    is_privileged = role in (Role.SUPER_ADMIN.value, Role.STAFF.value)
    filters: dict[str, Any] = {}
    if unit:
        filters["unit"] = unit
    if is_work_order is not None:
        filters["isWorkOrder"] = is_work_order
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
        Service,
        page=page,
        limit=limit,
        full=full,
        search=search,
        searchable_fields=("name", "code", "description"),
        filters=filters,
        sort_by=sort_by,
        order=order,
        default_sort="name",
        include_deleted=is_privileged and (deleted is not False),
    )


async def get_service_by_id(db: AsyncSession, service_id: str) -> Service | None:
    return (await db.execute(select(Service).where(Service.id == service_id))).scalar_one_or_none()


async def update_service(db: AsyncSession, service_id: str, data: dict[str, Any]) -> Service | None:
    s = await get_service_by_id(db, service_id)
    if not s:
        return None
    for k, v in data.items():
        if v is None:
            continue
        if k == "materials":
            s.materials = [m.model_dump() if hasattr(m, "model_dump") else m for m in v]
        elif k == "sizes":
            s.sizes = _normalize_sizes(v, float(data.get("price", s.price) or 0))
        elif hasattr(s, k):
            setattr(s, k, v)
    s.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(s)
    return s


async def remove_service(db: AsyncSession, service_id: str) -> Service | None:
    s = await get_service_by_id(db, service_id)
    if not s:
        return None
    s.active = False
    s.deleted = True
    s.deletedAt = datetime.now(timezone.utc)
    s.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(s)
    return s


async def retrieve_service(db: AsyncSession, service_id: str) -> Service | None:
    s = await get_service_by_id(db, service_id)
    if not s:
        return None
    s.active = True
    s.deleted = False
    s.deletedAt = None
    s.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(s)
    return s


async def set_service_active_status(db: AsyncSession, service_id: str, active: bool) -> Service | None:
    s = await get_service_by_id(db, service_id)
    if not s:
        return None
    s.active = active
    if active:
        s.deleted = False
        s.deletedAt = None
    s.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(s)
    return s


async def erase_service(db: AsyncSession, service_id: str) -> Service | None:
    s = await get_service_by_id(db, service_id)
    if not s:
        return None
    await db.delete(s)
    await db.commit()
    return s
