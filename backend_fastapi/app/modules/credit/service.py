from datetime import datetime, timezone
from typing import Any
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.utils.pagination import _escape_like
from app.modules.credit.models import CreditPayment
from app.modules.department.models import Department
from app.modules.user.models import User


def _serialize_credit(cp: CreditPayment) -> dict[str, Any]:
    return {
        "_id": cp.id,
        "id": cp.id,
        "amount": cp.amount,
        "paymentMethod": cp.paymentMethod,
        "otherPaymentMethod": cp.otherPaymentMethod,
        "date": cp.date.isoformat() if cp.date else None,
        "remarks": cp.remarks,
        "department": cp.department,
        "paidBy": cp.paidBy,
        "bills": cp.bills or [],
        "createdAt": cp.createdAt.isoformat() if cp.createdAt else None,
        "updatedAt": cp.updatedAt.isoformat() if cp.updatedAt else None,
    }


async def enhance_credits(db: AsyncSession, items: list[CreditPayment]) -> list[dict[str, Any]]:
    if not items:
        return []
    dept_ids = {c.department for c in items if c.department}
    user_ids = {c.paidBy for c in items if c.paidBy}

    depts = {}
    if dept_ids:
        res = await db.execute(select(Department).where(Department.id.in_(dept_ids)))
        depts = {d.id: {"_id": d.id, "id": d.id, "name": d.name, "code": d.code} for d in res.scalars()}

    users = {}
    if user_ids:
        res = await db.execute(select(User).where(User.id.in_(user_ids)))
        users = {
            u.id: {"_id": u.id, "id": u.id, "name": u.name, "email": u.email, "role": u.role}
            for u in res.scalars()
        }

    result = []
    for c in items:
        d = _serialize_credit(c)
        if c.department in depts:
            d["department"] = depts[c.department]
        if c.paidBy in users:
            d["paidBy"] = users[c.paidBy]
        result.append(d)
    return result


async def create_credit_payment(
    db: AsyncSession, data: dict[str, Any], paid_by: str
) -> dict[str, Any]:
    cp = CreditPayment(
        department=data["department"],
        bills=data["bills"],
        amount=data["amount"],
        paymentMethod=data["paymentMethod"],
        otherPaymentMethod=data.get("otherPaymentMethod"),
        remarks=data.get("remarks"),
        paidBy=paid_by,
    )
    db.add(cp)
    await db.commit()
    await db.refresh(cp)
    return (await enhance_credits(db, [cp]))[0]


async def get_all_credit_payments(
    db: AsyncSession,
    user: dict[str, Any],
    *,
    page: int = 1,
    limit: int = 10,
    full: bool = False,
    search: str | None = None,
    sort_by: str = "createdAt",
    sort_order: str = "desc",
    department: str | None = None,
    payment_method: str | None = None,
    paid_by: str | None = None,
) -> dict[str, Any]:
    stmt = select(CreditPayment)
    count_stmt = select(func.count()).select_from(CreditPayment)

    role = user.get("role")
    if role in ("branch_admin", "manager"):
        branch_id = user.get("branch")
        if branch_id:
            d_res = await db.execute(select(Department.id).where(Department.branch == branch_id))
            dept_ids = list(d_res.scalars()) or ["__NONE__"]
            stmt = stmt.where(CreditPayment.department.in_(dept_ids))
            count_stmt = count_stmt.where(CreditPayment.department.in_(dept_ids))
        else:
            stmt = stmt.where(CreditPayment.department == "__NONE__")
            count_stmt = count_stmt.where(CreditPayment.department == "__NONE__")
    elif role == "department_admin":
        dept_id = user.get("department") or "__NONE__"
        stmt = stmt.where(CreditPayment.department == dept_id)
        count_stmt = count_stmt.where(CreditPayment.department == dept_id)
    elif department:
        stmt = stmt.where(CreditPayment.department == department)
        count_stmt = count_stmt.where(CreditPayment.department == department)

    if payment_method:
        stmt = stmt.where(CreditPayment.paymentMethod == payment_method)
        count_stmt = count_stmt.where(CreditPayment.paymentMethod == payment_method)
    if paid_by:
        stmt = stmt.where(CreditPayment.paidBy == paid_by)
        count_stmt = count_stmt.where(CreditPayment.paidBy == paid_by)
    if search:
        cleaned = search.strip()
        if cleaned:
            pattern = f"%{_escape_like(cleaned)}%"
            stmt = stmt.where(CreditPayment.remarks.ilike(pattern, escape="\\"))
            count_stmt = count_stmt.where(CreditPayment.remarks.ilike(pattern, escape="\\"))

    allowed_sort = {
        "amount": CreditPayment.amount,
        "date": CreditPayment.date,
        "createdAt": CreditPayment.createdAt,
        "updatedAt": CreditPayment.updatedAt,
    }
    sort_col = allowed_sort.get(sort_by, CreditPayment.createdAt)
    stmt = stmt.order_by(sort_col.asc() if sort_order.lower() == "asc" else sort_col.desc())
    if full:
        stmt = stmt.limit(5000)
    else:
        stmt = stmt.offset((page - 1) * limit).limit(limit)

    total = (await db.execute(count_stmt)).scalar() or 0
    rows = list((await db.execute(stmt)).scalars())
    return {
        "data": await enhance_credits(db, rows),
        "total": total,
        "page": 1 if full else page,
        "limit": max(total, 1) if full else limit,
    }


async def get_credit_payment_by_id(db: AsyncSession, cp_id: str) -> dict[str, Any] | None:
    res = await db.execute(select(CreditPayment).where(CreditPayment.id == cp_id))
    cp = res.scalar_one_or_none()
    if not cp:
        return None
    return _serialize_credit(cp)


async def update_credit_payment(
    db: AsyncSession, cp_id: str, data: dict[str, Any]
) -> dict[str, Any] | None:
    res = await db.execute(select(CreditPayment).where(CreditPayment.id == cp_id))
    cp = res.scalar_one_or_none()
    if not cp:
        return None
    for k, v in data.items():
        if k == "date" and isinstance(v, datetime) and v.tzinfo is not None:
            v = v.astimezone(timezone.utc).replace(tzinfo=None)
        if hasattr(cp, k):
            setattr(cp, k, v)
    await db.commit()
    await db.refresh(cp)
    return (await enhance_credits(db, [cp]))[0]
