from typing import Any, Sequence
from sqlalchemy import asc, desc, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession


async def paginate_query(
    db: AsyncSession,
    model: Any,
    *,
    page: int = 1,
    limit: int = 10,
    search: str | None = None,
    searchable_fields: Sequence[str] = (),
    filters: dict[str, Any] | None = None,
    sort_by: str | None = None,
    order: str = "desc",
    default_sort: str = "createdAt",
    include_deleted: bool = False,
) -> tuple[list[Any], int]:
    """
    Generic async SQLAlchemy filter, search, sort, and pagination helper.
    Replaces Node's dynamicFilter().
    """
    stmt = select(model)
    count_stmt = select(func.count()).select_from(model)

    conditions = []

    if not include_deleted and hasattr(model, "deleted"):
        conditions.append(model.deleted.is_(False))

    if filters:
        for key, value in filters.items():
            if value is None or value == "" or not hasattr(model, key):
                continue
            col = getattr(model, key)
            if isinstance(value, (list, tuple, set)):
                conditions.append(col.in_(list(value)))
            else:
                conditions.append(col == value)

    if search and searchable_fields:
        term = f"%{search.strip()}%"
        search_conds = [
            getattr(model, field).ilike(term)
            for field in searchable_fields
            if hasattr(model, field)
        ]
        if search_conds:
            conditions.append(or_(*search_conds))

    if conditions:
        stmt = stmt.where(*conditions)
        count_stmt = count_stmt.where(*conditions)

    total = (await db.execute(count_stmt)).scalar() or 0

    table_cols = set(model.__table__.columns.keys()) - {"password"}
    sort_col_name = sort_by if (sort_by in table_cols and hasattr(model, sort_by)) else default_sort
    if sort_col_name in table_cols and hasattr(model, sort_col_name):
        sort_col = getattr(model, sort_col_name)
        stmt = stmt.order_by(asc(sort_col) if str(order).lower() == "asc" else desc(sort_col))

    safe_page = max(1, page)
    safe_limit = max(1, min(limit, 200))
    stmt = stmt.offset((safe_page - 1) * safe_limit).limit(safe_limit)

    items = list((await db.execute(stmt)).scalars().all())
    return items, total
