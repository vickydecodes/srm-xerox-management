from typing import Any, Sequence
from sqlalchemy import asc, desc, false, func, inspect, or_, select
from sqlalchemy.ext.asyncio import AsyncSession


def _escape_like(value: str) -> str:
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


async def paginate_query(
    db: AsyncSession,
    model: Any,
    *,
    page: int = 1,
    limit: int = 10,
    full: bool = False,
    search: str | None = None,
    searchable_fields: Sequence[str] = (),
    filters: dict[str, Any] | None = None,
    extra_conditions: Sequence[Any] = (),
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

    allowed_cols = set(inspect(model).column_attrs.keys()) - {"password"}
    conditions: list[Any] = list(extra_conditions)

    if not include_deleted and "deleted" in allowed_cols:
        conditions.append(model.deleted.is_(False))

    if filters:
        for key, value in filters.items():
            if value is None or value == "" or key not in allowed_cols:
                continue
            col = getattr(model, key)
            if isinstance(value, (list, tuple, set)):
                vals = list(value)
                conditions.append(col.in_(vals) if vals else false())
            else:
                conditions.append(col == value)

    if search and searchable_fields:
        cleaned = search.strip()
        if cleaned:
            term = f"%{_escape_like(cleaned)}%"
            search_conds = [
                getattr(model, field).ilike(term, escape="\\")
                for field in searchable_fields
                if field in allowed_cols
            ]
            if search_conds:
                conditions.append(or_(*search_conds))

    if conditions:
        stmt = stmt.where(*conditions)
        count_stmt = count_stmt.where(*conditions)

    total = (await db.execute(count_stmt)).scalar() or 0
    if total == 0:
        return [], 0

    sort_col_name = sort_by if (sort_by in allowed_cols) else default_sort
    if sort_col_name in allowed_cols:
        sort_col = getattr(model, sort_col_name)
        is_asc = str(order).lower() == "asc"
        order_clauses = [asc(sort_col) if is_asc else desc(sort_col)]
        if sort_col_name != "id" and "id" in allowed_cols:
            order_clauses.append(asc(model.id) if is_asc else desc(model.id))
        stmt = stmt.order_by(*order_clauses)

    if full:
        stmt = stmt.limit(5000)
    else:
        safe_page = max(1, page)
        safe_limit = max(1, min(limit, 200))
        stmt = stmt.offset((safe_page - 1) * safe_limit).limit(safe_limit)

    items = list((await db.execute(stmt)).scalars().all())
    return items, total
