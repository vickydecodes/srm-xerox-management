"""Lean, typed batch lookup helpers for populating foreign-key references.

Replaces repeated manual SELECT blocks across services while:
- Selecting only safe columns (never loading password hashes).
- Executing a single batched IN query per table (zero N+1 queries).
- Returning consistent `{_id, id, ...}` shapes for frontend parity.
"""

from collections.abc import Iterable, Sequence
from typing import Any
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.branch.models import Branch
from app.modules.department.models import Department
from app.modules.shop.models import Shop
from app.modules.user.models import User


def _clean_ids(ids: Iterable[Any]) -> set[Any]:
    return {i for i in ids if i is not None and i != ""}


async def fetch_map(
    db: AsyncSession,
    model: Any,
    ids: Iterable[Any],
    fields: Sequence[str],
) -> dict[Any, dict[str, Any]]:
    clean = _clean_ids(ids)
    if not clean:
        return {}
    cols = [model.id, *(getattr(model, f) for f in fields)]
    res = await db.execute(select(*cols).where(model.id.in_(clean)))
    return {
        r.id: {"_id": r.id, "id": r.id, **{f: getattr(r, f) for f in fields}}
        for r in res.all()
    }


async def fetch_branch_map(db: AsyncSession, ids: Iterable[Any]) -> dict[Any, dict[str, Any]]:
    return await fetch_map(db, Branch, ids, ("name", "code"))


async def fetch_dept_map(db: AsyncSession, ids: Iterable[Any]) -> dict[Any, dict[str, Any]]:
    return await fetch_map(db, Department, ids, ("name", "code"))


async def fetch_shop_map(db: AsyncSession, ids: Iterable[Any]) -> dict[Any, dict[str, Any]]:
    return await fetch_map(db, Shop, ids, ("name", "code"))


async def fetch_user_map(
    db: AsyncSession,
    ids: Iterable[Any],
    *,
    include_shop: bool = True,
) -> dict[Any, dict[str, Any]]:
    fields = ("name", "email", "role", "shop") if include_shop else ("name", "email", "role")
    return await fetch_map(db, User, ids, fields)
