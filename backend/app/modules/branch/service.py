from datetime import datetime, timezone
from typing import Any
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants.roles import Role
from app.core.utils.pagination import paginate_query
from app.modules.branch.models import Branch


def serialize_branch(branch: Branch) -> dict[str, Any]:
    return {
        "_id": branch.id,
        "id": branch.id,
        "name": branch.name,
        "code": branch.code,
        "active": branch.active,
        "deleted": branch.deleted,
        "deletedAt": branch.deletedAt.isoformat() if branch.deletedAt else None,
        "createdAt": branch.createdAt.isoformat() if branch.createdAt else None,
        "updatedAt": branch.updatedAt.isoformat() if branch.updatedAt else None,
    }


async def create_branch(db: AsyncSession, name: str, code: str) -> Branch:
    branch = Branch(name=name, code=code)
    db.add(branch)
    await db.commit()
    await db.refresh(branch)
    return branch


async def get_all_branches(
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
) -> tuple[list[Branch], int]:
    is_super = role == Role.SUPER_ADMIN.value
    filters: dict[str, Any] = {}

    if not is_super:
        filters["active"] = True
        filters["deleted"] = False
    else:
        if active is not None:
            filters["active"] = active
        if deleted is not None:
            filters["deleted"] = deleted

    return await paginate_query(
        db,
        Branch,
        page=page,
        limit=limit,
        full=full,
        search=search,
        searchable_fields=("name", "code"),
        filters=filters,
        sort_by=sort_by,
        order=order,
        default_sort="name",
        include_deleted=is_super and (deleted is not False),
    )


async def get_branch_by_id(db: AsyncSession, branch_id: str) -> Branch | None:
    result = await db.execute(select(Branch).where(Branch.id == branch_id))
    return result.scalar_one_or_none()


async def update_branch(
    db: AsyncSession, branch_id: str, data: dict[str, Any]
) -> Branch | None:
    branch = await get_branch_by_id(db, branch_id)
    if not branch:
        return None
    for key, value in data.items():
        if value is not None and hasattr(branch, key):
            setattr(branch, key, value)
    branch.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(branch)
    return branch


async def remove_branch(db: AsyncSession, branch_id: str) -> Branch | None:
    branch = await get_branch_by_id(db, branch_id)
    if not branch:
        return None
    branch.active = False
    branch.deleted = True
    branch.deletedAt = datetime.now(timezone.utc)
    branch.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(branch)
    return branch


async def retrieve_branch(db: AsyncSession, branch_id: str) -> Branch | None:
    branch = await get_branch_by_id(db, branch_id)
    if not branch:
        return None
    branch.active = True
    branch.deleted = False
    branch.deletedAt = None
    branch.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(branch)
    return branch


async def set_branch_active_status(
    db: AsyncSession, branch_id: str, active: bool
) -> Branch | None:
    branch = await get_branch_by_id(db, branch_id)
    if not branch:
        return None
    branch.active = active
    if active:
        branch.deleted = False
        branch.deletedAt = None
    branch.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(branch)
    return branch


async def erase_branch(db: AsyncSession, branch_id: str) -> Branch | None:
    branch = await get_branch_by_id(db, branch_id)
    if not branch:
        return None
    await db.delete(branch)
    await db.commit()
    return branch
