"""Lean, typed batch lookup helpers for populating foreign-key references.

Replaces repeated manual SELECT blocks across services while:
- Selecting only safe columns (never loading password hashes).
- Executing a single batched IN query per table (zero N+1 queries).
- Returning consistent `{_id, id, ...}` shapes for frontend parity.
"""

from collections.abc import Iterable
from typing import Any
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.branch.models import Branch
from app.modules.department.models import Department
from app.modules.shop.models import Shop
from app.modules.user.models import User


def _clean_ids(ids: Iterable[Any]) -> set[Any]:
    return {i for i in ids if i is not None and i != ""}


async def _fetch_basic_map(
    db: AsyncSession, model: Any, ids: Iterable[Any]
) -> dict[Any, dict[str, Any]]:
    clean = _clean_ids(ids)
    if not clean:
        return {}
    res = await db.execute(
        select(model.id, model.name, model.code).where(model.id.in_(clean))
    )
    return {r.id: {"_id": r.id, "id": r.id, "name": r.name, "code": r.code} for r in res.all()}


async def fetch_branch_map(db: AsyncSession, ids: Iterable[Any]) -> dict[Any, dict[str, Any]]:
    return await _fetch_basic_map(db, Branch, ids)


async def fetch_dept_map(db: AsyncSession, ids: Iterable[Any]) -> dict[Any, dict[str, Any]]:
    return await _fetch_basic_map(db, Department, ids)


async def fetch_shop_map(db: AsyncSession, ids: Iterable[Any]) -> dict[Any, dict[str, Any]]:
    return await _fetch_basic_map(db, Shop, ids)


async def fetch_user_map(
    db: AsyncSession,
    ids: Iterable[Any],
    *,
    include_shop: bool = True,
) -> dict[Any, dict[str, Any]]:
    clean = _clean_ids(ids)
    if not clean:
        return {}
    cols = (User.id, User.name, User.email, User.role, User.shop) if include_shop else (
        User.id, User.name, User.email, User.role
    )
    res = await db.execute(select(*cols).where(User.id.in_(clean)))
    if include_shop:
        return {
            r.id: {
                "_id": r.id,
                "id": r.id,
                "name": r.name,
                "email": r.email,
                "role": r.role,
                "shop": r.shop,
            }
            for r in res.all()
        }
    return {
        r.id: {"_id": r.id, "id": r.id, "name": r.name, "email": r.email, "role": r.role}
        for r in res.all()
    }
