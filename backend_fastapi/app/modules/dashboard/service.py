from datetime import datetime, timedelta, timezone
from typing import Any
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.bill.models import Bill, BillItem
from app.modules.branch.models import Branch
from app.modules.department.models import Department
from app.modules.inventory_product.models import InventoryProduct
from app.modules.order.models import Order
from app.modules.product.models import Product
from app.modules.service.models import Service
from app.modules.user.models import User


def _parse_dt(val: str) -> datetime:
    cleaned = val.replace("Z", "")
    dt = datetime.fromisoformat(cleaned)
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


async def _load_bills_with_items(
    db: AsyncSession,
    stmt: Any,
    start: datetime | None,
    end: datetime | None,
) -> list[dict[str, Any]]:
    if start is not None:
        stmt = stmt.where(Bill.createdAt >= start)
    if end is not None:
        stmt = stmt.where(Bill.createdAt <= end)
    stmt = stmt.order_by(Bill.createdAt.desc())
    bills = list((await db.execute(stmt)).scalars())
    if not bills:
        return []

    bill_ids = [b.id for b in bills]
    items_res = await db.execute(select(BillItem).where(BillItem.bill.in_(bill_ids)))
    items_map: dict[str, list[dict[str, Any]]] = {}
    for bi in items_res.scalars():
        items_map.setdefault(bi.bill, []).append(
            {
                "name": bi.name,
                "quantity": bi.quantity,
                "price": bi.price,
                "total": bi.total,
            }
        )

    return [
        {
            "_id": b.id,
            "id": b.id,
            "code": b.code,
            "total": float(b.total or 0.0),
            "paymentMethod": b.paymentMethod,
            "status": b.status,
            "branch": b.branch,
            "department": b.department,
            "createdAt": b.createdAt.isoformat() if b.createdAt else None,
            "_dt": b.createdAt,
            "items": items_map.get(b.id, []),
        }
        for b in bills
    ]


def _summarize_revenue(bills: list[dict[str, Any]]) -> dict[str, Any]:
    monthly: dict[str, dict[str, Any]] = {}
    total = 0.0
    for b in bills:
        val = float(b["total"] or 0.0)
        total += val
        dt = b.get("_dt")
        if dt:
            key = f"{dt.year}-{dt.month}"
            rec = monthly.setdefault(key, {"year": dt.year, "month": dt.month, "revenue": 0.0, "count": 0})
            rec["revenue"] += val
            rec["count"] += 1
    ordered = sorted(monthly.values(), key=lambda x: (x["year"], x["month"]))[-6:]
    return {"total": total, "monthly": ordered}


def _summarize_payment_methods(bills: list[dict[str, Any]]) -> list[dict[str, Any]]:
    methods: dict[str, dict[str, Any]] = {}
    for b in bills:
        m = b.get("paymentMethod") or "UNKNOWN"
        rec = methods.setdefault(m, {"method": m, "count": 0, "amount": 0.0})
        rec["count"] += 1
        rec["amount"] += float(b["total"] or 0.0)
    return list(methods.values())


def _summarize_top_items(bills: list[dict[str, Any]]) -> list[dict[str, Any]]:
    items: dict[str, dict[str, Any]] = {}
    for b in bills:
        for item in b.get("items") or []:
            name = item.get("name") or "Unknown item"
            qty = int(item.get("quantity") or 0)
            rev = float(item.get("total") if item.get("total") is not None else qty * float(item.get("price") or 0))
            rec = items.setdefault(name, {"_id": name, "count": 0, "revenue": 0.0})
            rec["count"] += qty
            rec["revenue"] += rev
    return sorted(items.values(), key=lambda x: x["count"], reverse=True)[:10]


def _summarize_bills_by_status(bills: list[dict[str, Any]]) -> list[dict[str, Any]]:
    statuses: dict[str, dict[str, Any]] = {}
    for b in bills:
        s = b.get("status") or "UNKNOWN"
        rec = statuses.setdefault(s, {"_id": s, "count": 0, "amount": 0.0})
        rec["count"] += 1
        rec["amount"] += float(b["total"] or 0.0)
    return list(statuses.values())


def _strip_dt(bills: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return [{k: v for k, v in b.items() if k != "_dt"} for b in bills]


async def _summarize_branch_revenue(db: AsyncSession, bills: list[dict[str, Any]]) -> list[dict[str, Any]]:
    groups: dict[str, dict[str, Any]] = {}
    for b in bills:
        bid = b.get("branch")
        if not bid:
            continue
        rec = groups.setdefault(bid, {"_id": bid, "total": 0.0, "count": 0})
        rec["total"] += float(b["total"] or 0.0)
        rec["count"] += 1
    names = {}
    if groups:
        res = await db.execute(select(Branch).where(Branch.id.in_(groups.keys())))
        names = {br.id: br.name for br in res.scalars()}
    return sorted(
        [{**g, "name": names.get(g["_id"], "Unknown Branch")} for g in groups.values()],
        key=lambda x: x["total"],
        reverse=True,
    )


async def _summarize_department_revenue(db: AsyncSession, bills: list[dict[str, Any]]) -> list[dict[str, Any]]:
    groups: dict[str, dict[str, Any]] = {}
    for b in bills:
        did = b.get("department")
        if not did:
            continue
        rec = groups.setdefault(did, {"_id": did, "total": 0.0, "count": 0})
        rec["total"] += float(b["total"] or 0.0)
        rec["count"] += 1
    names = {}
    if groups:
        res = await db.execute(select(Department).where(Department.id.in_(groups.keys())))
        names = {d.id: d.name for d in res.scalars()}
    return sorted(
        [{**g, "name": names.get(g["_id"], "Unknown Department")} for g in groups.values()],
        key=lambda x: x["total"],
        reverse=True,
    )


async def get_super_admin_dashboard(
    db: AsyncSession, *, variant: str | None = None, lt: str | None = None, gt: str | None = None
) -> dict[str, Any]:
    start, end = _date_bounds(variant, lt, gt)
    branch_count = (await db.execute(select(func.count()).select_from(Branch).where(Branch.active == True, Branch.deleted == False))).scalar() or 0
    dept_count = (await db.execute(select(func.count()).select_from(Department).where(Department.active == True, Department.deleted == False))).scalar() or 0
    user_count = (await db.execute(select(func.count()).select_from(User).where(User.active == True, User.deleted == False))).scalar() or 0
    product_count = (await db.execute(select(func.count()).select_from(Product).where(Product.active == True, Product.deleted == False))).scalar() or 0
    service_count = (await db.execute(select(func.count()).select_from(Service).where(Service.active == True, Service.deleted == False))).scalar() or 0
    pending_approvals = (await db.execute(select(func.count()).select_from(Order).where(Order.status == "pending", Order.deleted == False))).scalar() or 0
    unbilled_reqs = (await db.execute(select(func.count()).select_from(Order).where(Order.status == "in_progress", Order.deleted == False))).scalar() or 0

    bills = await _load_bills_with_items(db, select(Bill).where(Bill.deleted == False), start, end)
    paid = [b for b in bills if b["status"] == "PAID"]
    revenue = _summarize_revenue(paid)

    return {
        "stats": {
            "branches": branch_count,
            "departments": dept_count,
            "users": user_count,
            "products": product_count,
            "services": service_count,
            "totalBills": len(bills),
            "totalRevenue": revenue["total"],
            "pendingApprovals": pending_approvals,
            "unbilledRequisitions": unbilled_reqs,
        },
        "monthlyRevenue": revenue["monthly"],
        "paymentMethods": _summarize_payment_methods(paid),
        "branchRevenue": await _summarize_branch_revenue(db, paid),
        "recentBills": _strip_dt(bills),
        "topItems": _summarize_top_items(paid),
        "billsByStatus": _summarize_bills_by_status(bills),
    }


async def get_branch_admin_dashboard(
    db: AsyncSession, branch_id: str, *, variant: str | None = None, lt: str | None = None, gt: str | None = None
) -> dict[str, Any]:
    start, end = _date_bounds(variant, lt, gt)
    dept_count = (await db.execute(select(func.count()).select_from(Department).where(Department.branch == branch_id, Department.active == True, Department.deleted == False))).scalar() or 0
    user_count = (await db.execute(select(func.count()).select_from(User).where(User.branch == branch_id, User.active == True, User.deleted == False))).scalar() or 0
    inv_count = (await db.execute(select(func.count()).select_from(InventoryProduct).where(InventoryProduct.active == True, InventoryProduct.deleted == False))).scalar() or 0

    orders_res = await db.execute(select(Order).where(Order.branch == branch_id, Order.deleted == False))
    pending_orders = sum(
        1 for o in orders_res.scalars() if (o.branchAdminApproval or {}).get("status") == "pending"
    )

    bills = await _load_bills_with_items(
        db, select(Bill).where(Bill.branch == branch_id, Bill.deleted == False), start, end
    )
    paid = [b for b in bills if b["status"] == "PAID"]
    revenue = _summarize_revenue(paid)

    return {
        "stats": {
            "departments": dept_count,
            "users": user_count,
            "totalBills": len(bills),
            "inventoryProducts": inv_count,
            "totalRevenue": revenue["total"],
        },
        "monthlyRevenue": revenue["monthly"],
        "paymentMethods": _summarize_payment_methods(paid),
        "departmentRevenue": await _summarize_department_revenue(db, paid),
        "recentBills": _strip_dt(bills),
        "pendingOrders": pending_orders,
        "topItems": _summarize_top_items(paid),
        "billsByStatus": _summarize_bills_by_status(bills),
    }


async def get_department_admin_dashboard(
    db: AsyncSession, department_id: str, *, variant: str | None = None, lt: str | None = None, gt: str | None = None
) -> dict[str, Any]:
    start, end = _date_bounds(variant, lt, gt)
    dept = (await db.execute(select(Department).where(Department.id == department_id))).scalar_one_or_none()
    users_count = (await db.execute(select(func.count()).select_from(User).where(User.department == department_id, User.active == True, User.deleted == False))).scalar() or 0
    unbilled_reqs = (await db.execute(select(func.count()).select_from(Order).where(Order.department == department_id, Order.status == "in_progress", Order.deleted == False))).scalar() or 0

    ord_stmt = select(Order).where(Order.department == department_id, Order.deleted == False)
    if start is not None:
        ord_stmt = ord_stmt.where(Order.createdAt >= start)
    if end is not None:
        ord_stmt = ord_stmt.where(Order.createdAt <= end)
    ord_stmt = ord_stmt.order_by(Order.createdAt.desc())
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

    bills = await _load_bills_with_items(
        db, select(Bill).where(Bill.department == department_id, Bill.deleted == False), start, end
    )
    paid = [b for b in bills if b["status"] == "PAID"]
    revenue = _summarize_revenue(paid)

    unpaid_credit_res = await db.execute(
        select(func.coalesce(func.sum(Bill.total), 0.0)).where(
            Bill.department == department_id,
            Bill.status == "UNPAID",
            Bill.paymentMethod == "CREDIT",
            Bill.deleted == False,
        )
    )
    fallback_outstanding = float(unpaid_credit_res.scalar() or 0.0)

    return {
        "stats": {
            "users": users_count,
            "totalBills": len(bills),
            "totalSpend": revenue["total"],
            "outstandingCredit": dept.outstandingCredit if (dept and dept.outstandingCredit is not None) else fallback_outstanding,
            "creditBalance": dept.creditBalance if (dept and dept.creditBalance is not None) else 0.0,
            "pendingOrders": unbilled_reqs,
        },
        "recentOrders": recent_orders,
        "recentBills": _strip_dt(bills),
    }


async def get_shop_admin_dashboard(
    db: AsyncSession, shop_id: str, *, variant: str | None = None, lt: str | None = None, gt: str | None = None
) -> dict[str, Any]:
    start, end = _date_bounds(variant, lt, gt)
    users_res = await db.execute(select(User).where(User.shop == shop_id, User.deleted == False))
    shop_users = list(users_res.scalars())
    user_ids = [u.id for u in shop_users] or ["__NONE__"]
    staff_count = sum(1 for u in shop_users if u.active and u.role == "staff")

    pending_orders = (await db.execute(select(func.count()).select_from(Order).where(Order.shop == shop_id, Order.status == "in_progress", Order.deleted == False))).scalar() or 0
    bills = await _load_bills_with_items(
        db, select(Bill).where(Bill.createdBy.in_(user_ids), Bill.deleted == False), start, end
    )
    paid = [b for b in bills if b["status"] == "PAID"]
    revenue = _summarize_revenue(paid)

    return {
        "stats": {
            "staff": staff_count,
            "totalBills": len(bills),
            "totalRevenue": revenue["total"],
            "pendingOrders": pending_orders,
        },
        "recentBills": _strip_dt(bills),
        "topItems": _summarize_top_items(paid),
        "monthlyRevenue": revenue["monthly"],
    }


async def get_staff_dashboard(
    db: AsyncSession, user_id: str, *, variant: str | None = None, lt: str | None = None, gt: str | None = None
) -> dict[str, Any]:
    start, end = _date_bounds(variant, lt, gt)
    bills = await _load_bills_with_items(
        db, select(Bill).where(Bill.createdBy == user_id, Bill.deleted == False), start, end
    )
    paid = [b for b in bills if b["status"] == "PAID"]
    revenue = _summarize_revenue(paid)

    return {
        "stats": {
            "totalBills": len(bills),
            "totalPaidBills": len(paid),
            "totalRevenue": revenue["total"],
        },
        "recentBills": _strip_dt(bills),
        "paymentMethods": _summarize_payment_methods(paid),
        "monthlyRevenue": revenue["monthly"],
        "topItems": _summarize_top_items(paid),
    }
