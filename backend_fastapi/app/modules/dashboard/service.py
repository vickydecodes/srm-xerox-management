from datetime import datetime, timedelta, timezone
from typing import Any
from fastapi import HTTPException
from sqlalchemy import func, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.bill.models import Bill, BillItem
from app.modules.branch.models import Branch
from app.modules.department.models import Department
from app.modules.order.models import Order
from app.modules.user.models import User


def _parse_dt(val: str) -> datetime:
    cleaned = val.replace("Z", "")
    try:
        dt = datetime.fromisoformat(cleaned)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid date format: {val}")
    if dt.tzinfo is not None:
        return dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


def _date_bounds(
    variant: str | None = None,
    lt: str | None = None,
    gt: str | None = None,
) -> tuple[datetime | None, datetime | None]:
    if variant:
        v = variant.lower().strip()
        now = datetime.now(timezone.utc).replace(tzinfo=None)
        if v in ("daily", "1d"):
            start = now.replace(hour=0, minute=0, second=0, microsecond=0)
            return start, now
        if v in ("weekly", "7d"):
            return now - timedelta(days=7), now
        if v in ("monthly", "30d"):
            return now - timedelta(days=30), now
    start = _parse_dt(gt) if gt else None
    end = _parse_dt(lt) if lt else None
    return start, end


def _bill_scope_sql(
    *,
    branch_id: str | None = None,
    department_id: str | None = None,
    user_id: str | None = None,
    created_by_ids: list[str] | None = None,
    start: datetime | None = None,
    end: datetime | None = None,
    alias: str = "b",
) -> tuple[str, dict[str, Any]]:
    clauses = [f"{alias}.deleted = false"]
    params: dict[str, Any] = {}
    if branch_id is not None:
        clauses.append(f"{alias}.branch = :branch_id")
        params["branch_id"] = branch_id
    if department_id is not None:
        clauses.append(f"{alias}.department = :department_id")
        params["department_id"] = department_id
    if user_id is not None:
        clauses.append(f'{alias}."createdBy" = :user_id')
        params["user_id"] = user_id
    if created_by_ids is not None:
        clauses.append(f'{alias}."createdBy" = ANY(:created_by_ids)')
        params["created_by_ids"] = created_by_ids
    if start is not None:
        clauses.append(f'{alias}."createdAt" >= :start_dt')
        params["start_dt"] = start
    if end is not None:
        clauses.append(f'{alias}."createdAt" <= :end_dt')
        params["end_dt"] = end
    return " AND ".join(clauses), params


async def _aggregate_bills(
    db: AsyncSession,
    *,
    branch_id: str | None = None,
    department_id: str | None = None,
    user_id: str | None = None,
    created_by_ids: list[str] | None = None,
    start: datetime | None = None,
    end: datetime | None = None,
    include_payment_methods: bool = False,
    include_status: bool = False,
    include_top_items: bool = False,
    include_branch_revenue: bool = False,
    include_department_revenue: bool = False,
) -> dict[str, Any]:
    where_sql, params = _bill_scope_sql(
        branch_id=branch_id,
        department_id=department_id,
        user_id=user_id,
        created_by_ids=created_by_ids,
        start=start,
        end=end,
    )

    # 1. Core totals (all bills vs PAID bills)
    totals_row = (
        await db.execute(
            text(
                f'SELECT '
                f'COUNT(*) AS total_bills, '
                f"COUNT(*) FILTER (WHERE b.status = 'PAID') AS total_paid_bills, "
                f"COALESCE(SUM(b.total) FILTER (WHERE b.status = 'PAID'), 0.0) AS total_revenue "
                f'FROM "Bill" b WHERE {where_sql}'
            ),
            params,
        )
    ).mappings().one()

    # 2. Monthly revenue (PAID, last 6 months, ascending)
    monthly_rows = (
        await db.execute(
            text(
                f'SELECT '
                f'EXTRACT(YEAR FROM b."createdAt")::int AS year, '
                f'EXTRACT(MONTH FROM b."createdAt")::int AS month, '
                f'COALESCE(SUM(b.total), 0.0) AS revenue, '
                f'COUNT(*)::int AS count '
                f'FROM "Bill" b '
                f"WHERE {where_sql} AND b.status = 'PAID' "
                f"GROUP BY year, month "
                f"ORDER BY year DESC, month DESC "
                f"LIMIT 6"
            ),
            params,
        )
    ).mappings().all()
    monthly = [
        {
            "year": int(r["year"]),
            "month": int(r["month"]),
            "revenue": float(r["revenue"] or 0.0),
            "count": int(r["count"] or 0),
        }
        for r in reversed(monthly_rows)
    ]

    out: dict[str, Any] = {
        "totalBills": int(totals_row["total_bills"] or 0),
        "totalPaidBills": int(totals_row["total_paid_bills"] or 0),
        "totalRevenue": float(totals_row["total_revenue"] or 0.0),
        "monthlyRevenue": monthly,
    }

    if include_payment_methods:
        pm_rows = (
            await db.execute(
                text(
                    f"SELECT COALESCE(b.\"paymentMethod\", 'UNKNOWN') AS method, "
                    f"COUNT(*)::int AS count, "
                    f"COALESCE(SUM(b.total), 0.0) AS amount "
                    f'FROM "Bill" b '
                    f"WHERE {where_sql} AND b.status = 'PAID' "
                    f"GROUP BY method"
                ),
                params,
            )
        ).mappings().all()
        out["paymentMethods"] = [
            {"method": r["method"], "count": int(r["count"]), "amount": float(r["amount"] or 0.0)}
            for r in pm_rows
        ]

    if include_status:
        st_rows = (
            await db.execute(
                text(
                    f"SELECT COALESCE(b.status, 'UNKNOWN') AS status, "
                    f"COUNT(*)::int AS count, "
                    f"COALESCE(SUM(b.total), 0.0) AS amount "
                    f'FROM "Bill" b '
                    f"WHERE {where_sql} "
                    f"GROUP BY status"
                ),
                params,
            )
        ).mappings().all()
        out["billsByStatus"] = [
            {"_id": r["status"], "count": int(r["count"]), "amount": float(r["amount"] or 0.0)}
            for r in st_rows
        ]

    if include_top_items:
        ti_rows = (
            await db.execute(
                text(
                    f"SELECT COALESCE(bi.name, 'Unknown item') AS name, "
                    f"COALESCE(SUM(bi.quantity), 0)::int AS count, "
                    f"COALESCE(SUM(COALESCE(bi.total, bi.quantity * bi.price)), 0.0) AS revenue "
                    f'FROM "BillItem" bi '
                    f'JOIN "Bill" b ON b."_id" = bi.bill '
                    f"WHERE {where_sql} AND b.status = 'PAID' "
                    f"GROUP BY name "
                    f"ORDER BY count DESC "
                    f"LIMIT 10"
                ),
                params,
            )
        ).mappings().all()
        out["topItems"] = [
            {"_id": r["name"], "count": int(r["count"]), "revenue": float(r["revenue"] or 0.0)}
            for r in ti_rows
        ]

    if include_branch_revenue:
        br_rows = (
            await db.execute(
                text(
                    f"SELECT b.branch AS id, "
                    f"COALESCE(br.name, 'Unknown Branch') AS name, "
                    f"COALESCE(SUM(b.total), 0.0) AS total, "
                    f"COUNT(*)::int AS count "
                    f'FROM "Bill" b '
                    f'LEFT JOIN "Branch" br ON br."_id" = b.branch '
                    f"WHERE {where_sql} AND b.status = 'PAID' AND b.branch IS NOT NULL "
                    f"GROUP BY b.branch, br.name "
                    f"ORDER BY total DESC"
                ),
                params,
            )
        ).mappings().all()
        out["branchRevenue"] = [
            {"_id": r["id"], "name": r["name"], "total": float(r["total"] or 0.0), "count": int(r["count"])}
            for r in br_rows
        ]

    if include_department_revenue:
        dp_rows = (
            await db.execute(
                text(
                    f"SELECT b.department AS id, "
                    f"COALESCE(d.name, 'Unknown Department') AS name, "
                    f"COALESCE(SUM(b.total), 0.0) AS total, "
                    f"COUNT(*)::int AS count "
                    f'FROM "Bill" b '
                    f'LEFT JOIN "Department" d ON d."_id" = b.department '
                    f"WHERE {where_sql} AND b.status = 'PAID' AND b.department IS NOT NULL "
                    f"GROUP BY b.department, d.name "
                    f"ORDER BY total DESC"
                ),
                params,
            )
        ).mappings().all()
        out["departmentRevenue"] = [
            {"_id": r["id"], "name": r["name"], "total": float(r["total"] or 0.0), "count": int(r["count"])}
            for r in dp_rows
        ]

    return out


async def _load_recent_bills(
    db: AsyncSession,
    stmt: Any,
    start: datetime | None,
    end: datetime | None,
    limit: int = 10,
) -> list[dict[str, Any]]:
    if start is not None:
        stmt = stmt.where(Bill.createdAt >= start)
    if end is not None:
        stmt = stmt.where(Bill.createdAt <= end)
    stmt = stmt.order_by(Bill.createdAt.desc()).limit(limit)
    bills = list((await db.execute(stmt)).scalars())
    if not bills:
        return []

    bill_ids = [b.id for b in bills]
    branch_ids = {b.branch for b in bills if b.branch}
    dept_ids = {b.department for b in bills if b.department}
    user_ids = {b.createdBy for b in bills if b.createdBy}

    items_res = await db.execute(select(BillItem).where(BillItem.bill.in_(bill_ids)))
    items_map: dict[str, list[dict[str, Any]]] = {}
    for bi in items_res.scalars():
        items_map.setdefault(bi.bill, []).append(
            {
                "_id": bi.id,
                "name": bi.name,
                "type": bi.type,
                "quantity": bi.quantity,
                "price": bi.price,
                "total": bi.total,
            }
        )

    branches: dict[str, dict[str, Any]] = {}
    if branch_ids:
        res = await db.execute(
            select(Branch.id, Branch.name, Branch.code).where(Branch.id.in_(branch_ids))
        )
        branches = {r.id: {"_id": r.id, "id": r.id, "name": r.name, "code": r.code} for r in res.all()}

    depts: dict[str, dict[str, Any]] = {}
    if dept_ids:
        res = await db.execute(
            select(Department.id, Department.name, Department.code).where(Department.id.in_(dept_ids))
        )
        depts = {r.id: {"_id": r.id, "id": r.id, "name": r.name, "code": r.code} for r in res.all()}

    users: dict[str, dict[str, Any]] = {}
    if user_ids:
        res = await db.execute(
            select(User.id, User.name, User.email, User.role).where(User.id.in_(user_ids))
        )
        users = {
            r.id: {"_id": r.id, "id": r.id, "name": r.name, "email": r.email, "role": r.role}
            for r in res.all()
        }

    return [
        {
            "_id": b.id,
            "id": b.id,
            "code": b.code,
            "subtotal": float(b.subtotal or 0.0),
            "discount": float(b.discount or 0.0),
            "tax": float(b.tax or 0.0),
            "total": float(b.total or 0.0),
            "paymentMethod": b.paymentMethod,
            "status": b.status,
            "approvalStatus": b.approvalStatus,
            "branch": branches.get(b.branch, b.branch) if b.branch else None,
            "department": depts.get(b.department, b.department) if b.department else None,
            "createdBy": users.get(b.createdBy, b.createdBy) if b.createdBy else None,
            "createdAt": b.createdAt.isoformat() if b.createdAt else None,
            "items": items_map.get(b.id, []),
        }
        for b in bills
    ]


async def get_super_admin_dashboard(
    db: AsyncSession, *, variant: str | None = None, lt: str | None = None, gt: str | None = None
) -> dict[str, Any]:
    start, end = _date_bounds(variant, lt, gt)
    counts_row = (
        await db.execute(
            text(
                'SELECT '
                '(SELECT COUNT(*) FROM "Branch" WHERE active = true AND deleted = false) AS branches, '
                '(SELECT COUNT(*) FROM "Department" WHERE active = true AND deleted = false) AS departments, '
                '(SELECT COUNT(*) FROM "User" WHERE active = true AND deleted = false) AS users, '
                '(SELECT COUNT(*) FROM "Product" WHERE active = true AND deleted = false) AS products, '
                '(SELECT COUNT(*) FROM "Service" WHERE active = true AND deleted = false) AS services, '
                '(SELECT COUNT(*) FROM "Order" WHERE status = \'pending\' AND deleted = false) AS pending_approvals, '
                '(SELECT COUNT(*) FROM "Order" WHERE status = \'in_progress\' AND deleted = false) AS unbilled_reqs'
            )
        )
    ).mappings().one()

    agg = await _aggregate_bills(
        db,
        start=start,
        end=end,
        include_payment_methods=True,
        include_status=True,
        include_top_items=True,
        include_branch_revenue=True,
    )
    recent_bills = await _load_recent_bills(db, select(Bill).where(Bill.deleted == False), start, end, limit=10)

    return {
        "stats": {
            "branches": int(counts_row["branches"] or 0),
            "departments": int(counts_row["departments"] or 0),
            "users": int(counts_row["users"] or 0),
            "products": int(counts_row["products"] or 0),
            "services": int(counts_row["services"] or 0),
            "totalBills": agg["totalBills"],
            "totalRevenue": agg["totalRevenue"],
            "pendingApprovals": int(counts_row["pending_approvals"] or 0),
            "unbilledRequisitions": int(counts_row["unbilled_reqs"] or 0),
        },
        "monthlyRevenue": agg["monthlyRevenue"],
        "paymentMethods": agg["paymentMethods"],
        "branchRevenue": agg["branchRevenue"],
        "recentBills": recent_bills,
        "topItems": agg["topItems"],
        "billsByStatus": agg["billsByStatus"],
    }


async def get_branch_admin_dashboard(
    db: AsyncSession, branch_id: str, *, variant: str | None = None, lt: str | None = None, gt: str | None = None
) -> dict[str, Any]:
    start, end = _date_bounds(variant, lt, gt)
    counts_row = (
        await db.execute(
            text(
                'SELECT '
                '(SELECT COUNT(*) FROM "Department" WHERE branch = :bid AND active = true AND deleted = false) AS departments, '
                '(SELECT COUNT(*) FROM "User" WHERE branch = :bid AND active = true AND deleted = false) AS users, '
                '(SELECT COUNT(*) FROM "InventoryProduct" WHERE active = true AND deleted = false) AS inv_products, '
                '(SELECT COUNT(*) FROM "Order" WHERE branch = :bid AND deleted = false AND ("branchAdminApproval"->>\'status\') = \'pending\') AS pending_orders'
            ),
            {"bid": branch_id},
        )
    ).mappings().one()

    agg = await _aggregate_bills(
        db,
        branch_id=branch_id,
        start=start,
        end=end,
        include_payment_methods=True,
        include_status=True,
        include_top_items=True,
        include_department_revenue=True,
    )
    recent_bills = await _load_recent_bills(
        db, select(Bill).where(Bill.branch == branch_id, Bill.deleted == False), start, end, limit=10
    )

    return {
        "stats": {
            "departments": int(counts_row["departments"] or 0),
            "users": int(counts_row["users"] or 0),
            "totalBills": agg["totalBills"],
            "inventoryProducts": int(counts_row["inv_products"] or 0),
            "totalRevenue": agg["totalRevenue"],
        },
        "monthlyRevenue": agg["monthlyRevenue"],
        "paymentMethods": agg["paymentMethods"],
        "departmentRevenue": agg["departmentRevenue"],
        "recentBills": recent_bills,
        "pendingOrders": int(counts_row["pending_orders"] or 0),
        "topItems": agg["topItems"],
        "billsByStatus": agg["billsByStatus"],
    }


async def get_department_admin_dashboard(
    db: AsyncSession, department_id: str, *, variant: str | None = None, lt: str | None = None, gt: str | None = None
) -> dict[str, Any]:
    start, end = _date_bounds(variant, lt, gt)
    dept = (
        await db.execute(
            select(Department.outstandingCredit, Department.creditBalance).where(Department.id == department_id)
        )
    ).first()
    counts_row = (
        await db.execute(
            text(
                'SELECT '
                '(SELECT COUNT(*) FROM "User" WHERE department = :did AND active = true AND deleted = false) AS users, '
                '(SELECT COUNT(*) FROM "Order" WHERE department = :did AND status = \'in_progress\' AND deleted = false) AS unbilled_reqs, '
                '(SELECT COALESCE(SUM(total), 0.0) FROM "Bill" WHERE department = :did AND status = \'UNPAID\' AND "paymentMethod" = \'CREDIT\' AND deleted = false) AS fallback_outstanding'
            ),
            {"did": department_id},
        )
    ).mappings().one()

    ord_stmt = select(Order).where(Order.department == department_id, Order.deleted == False)
    if start is not None:
        ord_stmt = ord_stmt.where(Order.createdAt >= start)
    if end is not None:
        ord_stmt = ord_stmt.where(Order.createdAt <= end)
    ord_stmt = ord_stmt.order_by(Order.createdAt.desc()).limit(10)
    recent_orders = [
        {
            "_id": o._id,
            "code": o.code,
            "orderType": o.orderType,
            "status": o.status,
            "purpose": o.purpose,
            "createdAt": o.createdAt.isoformat() if o.createdAt else None,
        }
        for o in (await db.execute(ord_stmt)).scalars()
    ]

    agg = await _aggregate_bills(db, department_id=department_id, start=start, end=end)
    recent_bills = await _load_recent_bills(
        db, select(Bill).where(Bill.department == department_id, Bill.deleted == False), start, end, limit=10
    )

    return {
        "stats": {
            "users": int(counts_row["users"] or 0),
            "totalBills": agg["totalBills"],
            "totalSpend": agg["totalRevenue"],
            "outstandingCredit": dept.outstandingCredit if (dept and dept.outstandingCredit is not None) else float(counts_row["fallback_outstanding"] or 0.0),
            "creditBalance": dept.creditBalance if (dept and dept.creditBalance is not None) else 0.0,
            "pendingOrders": int(counts_row["unbilled_reqs"] or 0),
        },
        "recentOrders": recent_orders,
        "recentBills": recent_bills,
    }


async def get_shop_admin_dashboard(
    db: AsyncSession, shop_id: str, *, variant: str | None = None, lt: str | None = None, gt: str | None = None
) -> dict[str, Any]:
    start, end = _date_bounds(variant, lt, gt)
    users_res = await db.execute(
        select(User.id, User.active, User.role).where(User.shop == shop_id, User.deleted == False)
    )
    shop_users = users_res.all()
    user_ids = [u.id for u in shop_users] or ["__NONE__"]
    staff_count = sum(1 for u in shop_users if u.active and u.role == "staff")

    pending_orders = (
        await db.execute(
            select(func.count())
            .select_from(Order)
            .where(Order.shop == shop_id, Order.status == "in_progress", Order.deleted == False)
        )
    ).scalar() or 0

    agg = await _aggregate_bills(
        db,
        created_by_ids=user_ids,
        start=start,
        end=end,
        include_top_items=True,
    )
    recent_bills = await _load_recent_bills(
        db, select(Bill).where(Bill.createdBy.in_(user_ids), Bill.deleted == False), start, end, limit=10
    )

    return {
        "stats": {
            "staff": staff_count,
            "totalBills": agg["totalBills"],
            "totalRevenue": agg["totalRevenue"],
            "pendingOrders": pending_orders,
        },
        "recentBills": recent_bills,
        "topItems": agg["topItems"],
        "monthlyRevenue": agg["monthlyRevenue"],
    }


async def get_staff_dashboard(
    db: AsyncSession, user_id: str, *, variant: str | None = None, lt: str | None = None, gt: str | None = None
) -> dict[str, Any]:
    start, end = _date_bounds(variant, lt, gt)
    agg = await _aggregate_bills(
        db,
        user_id=user_id,
        start=start,
        end=end,
        include_payment_methods=True,
        include_top_items=True,
    )
    recent_bills = await _load_recent_bills(
        db, select(Bill).where(Bill.createdBy == user_id, Bill.deleted == False), start, end, limit=10
    )

    return {
        "stats": {
            "totalBills": agg["totalBills"],
            "totalPaidBills": agg["totalPaidBills"],
            "totalRevenue": agg["totalRevenue"],
        },
        "recentBills": recent_bills,
        "paymentMethods": agg["paymentMethods"],
        "monthlyRevenue": agg["monthlyRevenue"],
        "topItems": agg["topItems"],
    }
