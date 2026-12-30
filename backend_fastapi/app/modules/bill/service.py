from datetime import datetime, timezone
from typing import Any
import uuid
from fastapi import HTTPException
from sqlalchemy import delete, func, or_, select, text, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.utils.counter import next_counter_code
from app.core.utils.pagination import _escape_like
from app.modules.bill.models import Bill, BillItem
from app.modules.branch.models import Branch
from app.modules.department.models import Department
from app.modules.department.service import apply_credit_balance
from app.modules.inventory_product.models import InventoryProduct
from app.modules.order.models import EventOrder, Order, XeroxOrder
from app.modules.service.models import Service
from app.modules.shop.models import Shop
from app.modules.user.models import User


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


async def _generate_bill_code(db: AsyncSession) -> str:
    return await next_counter_code(db, "bill", "B-", pad=3)


def _extract_raw_id(raw_id: Any) -> str | None:
    if isinstance(raw_id, dict):
        id_str = raw_id.get("_id") or raw_id.get("id")
    else:
        id_str = raw_id
    return str(id_str) if id_str else None


async def adjust_stock_for_bill(
    db: AsyncSession,
    old_items: list[dict[str, Any]],
    new_items: list[dict[str, Any]],
) -> None:
    service_ids = {
        str(item["item"])
        for item in (*old_items, *new_items)
        if item.get("type") == "Service" and item.get("item")
    }

    service_map: dict[str, Service] = {}
    raw_material_ids: set[str] = set()
    if service_ids:
        res = await db.execute(select(Service).where(Service.id.in_(service_ids)))
        for s in res.scalars():
            service_map[str(s.id)] = s
            if isinstance(s.materials, list):
                for m in s.materials:
                    if isinstance(m, dict):
                        rid = _extract_raw_id(m.get("product"))
                        if rid:
                            raw_material_ids.add(rid)

    # Batch-resolve all service material IDs in a single query (eliminates N+1)
    material_id_map: dict[str, str] = {}
    if raw_material_ids:
        ip_res = await db.execute(
            select(InventoryProduct.id, InventoryProduct.product).where(
                or_(
                    InventoryProduct.id.in_(raw_material_ids),
                    InventoryProduct.product.in_(raw_material_ids),
                )
            )
        )
        for ip_id, prod_id in ip_res.all():
            material_id_map[str(ip_id)] = str(ip_id)
            if prod_id:
                material_id_map[str(prod_id)] = str(ip_id)

    def build_qty_map(items: list[dict[str, Any]]) -> dict[str, int]:
        qty_map: dict[str, int] = {}
        for item in items:
            itype = item.get("type")
            item_id = str(item.get("item") or "")
            qty = int(item.get("quantity") or 0)
            if itype == "InventoryProduct" and item_id:
                qty_map[item_id] = qty_map.get(item_id, 0) + qty
            elif itype == "Service" and item_id:
                svc = service_map.get(item_id)
                if svc and isinstance(svc.materials, list):
                    for m in svc.materials:
                        if not isinstance(m, dict):
                            continue
                        raw_mid = _extract_raw_id(m.get("product"))
                        if not raw_mid:
                            continue
                        m_id = material_id_map.get(raw_mid, raw_mid)
                        m_qty = qty * float(m.get("quantity") or 1)
                        qty_map[m_id] = qty_map.get(m_id, 0.0) + m_qty
        return qty_map

    old_map = build_qty_map(old_items)
    new_map = build_qty_map(new_items)

    all_ids = set(old_map.keys()) | set(new_map.keys())
    for item_id in all_ids:
        diff = new_map.get(item_id, 0) - old_map.get(item_id, 0)
        if diff > 0:
            res = await db.execute(
                update(InventoryProduct)
                .where(InventoryProduct.id == item_id, InventoryProduct.quantity >= diff)
                .values(quantity=InventoryProduct.quantity - diff)
            )
            if res.rowcount == 0:
                avail_res = await db.execute(
                    select(InventoryProduct.quantity).where(InventoryProduct.id == item_id)
                )
                available = avail_res.scalar_one_or_none()
                raise HTTPException(
                    status_code=400,
                    detail=f"Insufficient stock. Available: {available if available is not None else 0}, Requested: {diff}",
                )
        elif diff < 0:
            await db.execute(
                update(InventoryProduct)
                .where(InventoryProduct.id == item_id)
                .values(quantity=InventoryProduct.quantity + abs(diff))
            )


def _serialize_bill_item(item: BillItem) -> dict[str, Any]:
    return {
        "_id": item.id,
        "id": item.id,
        "type": item.type,
        "item": item.item,
        "name": item.name,
        "quantity": item.quantity,
        "price": item.price,
        "total": item.total,
        "bill": item.bill,
    }


def _serialize_bill(b: Bill) -> dict[str, Any]:
    return {
        "_id": b.id,
        "id": b.id,
        "code": b.code,
        "subtotal": b.subtotal,
        "discount": b.discount,
        "tax": b.tax,
        "total": b.total,
        "paymentMethod": b.paymentMethod,
        "status": b.status,
        "approvalStatus": b.approvalStatus,
        "remarks": b.remarks,
        "branch": b.branch,
        "department": b.department,
        "shop": b.shop,
        "order": b.order,
        "eventOrder": b.eventOrder,
        "xeroxOrder": b.xeroxOrder,
        "createdBy": b.createdBy,
        "approvedBy": b.approvedBy,
        "approvedAt": b.approvedAt.isoformat() if b.approvedAt else None,
        "deleted": b.deleted,
        "deletedAt": b.deletedAt.isoformat() if b.deletedAt else None,
        "createdAt": b.createdAt.isoformat() if b.createdAt else None,
        "updatedAt": b.updatedAt.isoformat() if b.updatedAt else None,
        "items": [],
    }


async def enhance_bills(db: AsyncSession, bills: list[Bill]) -> list[dict[str, Any]]:
    if not bills:
        return []

    bill_ids = [b.id for b in bills]
    branch_ids = {b.branch for b in bills if b.branch}
    dept_ids = {b.department for b in bills if b.department}
    shop_ids = {b.shop for b in bills if b.shop}
    user_ids = {uid for b in bills for uid in (b.createdBy, b.approvedBy) if uid}

    items_res = await db.execute(select(BillItem).where(BillItem.bill.in_(bill_ids)))
    items_by_bill: dict[str, list[dict[str, Any]]] = {}
    for bi in items_res.scalars():
        items_by_bill.setdefault(bi.bill, []).append(_serialize_bill_item(bi))

    branches = {}
    if branch_ids:
        res = await db.execute(select(Branch.id, Branch.name, Branch.code).where(Branch.id.in_(branch_ids)))
        branches = {r.id: {"_id": r.id, "id": r.id, "name": r.name, "code": r.code} for r in res.all()}

    depts = {}
    if dept_ids:
        res = await db.execute(
            select(Department.id, Department.name, Department.code).where(Department.id.in_(dept_ids))
        )
        depts = {r.id: {"_id": r.id, "id": r.id, "name": r.name, "code": r.code} for r in res.all()}

    shops = {}
    if shop_ids:
        res = await db.execute(select(Shop.id, Shop.name, Shop.code).where(Shop.id.in_(shop_ids)))
        shops = {r.id: {"_id": r.id, "id": r.id, "name": r.name, "code": r.code} for r in res.all()}

    users = {}
    if user_ids:
        res = await db.execute(
            select(User.id, User.name, User.email, User.role, User.shop).where(User.id.in_(user_ids))
        )
        users = {
            r.id: {"_id": r.id, "id": r.id, "name": r.name, "email": r.email, "role": r.role, "shop": r.shop}
            for r in res.all()
        }

    result = []
    for b in bills:
        d = _serialize_bill(b)
        d["items"] = items_by_bill.get(b.id, [])
        if b.branch and b.branch in branches:
            d["branch"] = branches[b.branch]
        if b.department and b.department in depts:
            d["department"] = depts[b.department]
        if b.shop and b.shop in shops:
            d["shop"] = shops[b.shop]
        if b.createdBy and b.createdBy in users:
            d["createdBy"] = users[b.createdBy]
        if b.approvedBy and b.approvedBy in users:
            d["approvedBy"] = users[b.approvedBy]
        result.append(d)
    return result


async def enhance_bill(db: AsyncSession, bill: Bill) -> dict[str, Any]:
    return (await enhance_bills(db, [bill]))[0]


async def create_bill(db: AsyncSession, data: dict[str, Any], created_by: str) -> dict[str, Any]:
    is_linked = bool(data.get("order") or data.get("eventOrder") or data.get("xeroxOrder"))

    if data["paymentMethod"] == "CREDIT" and not is_linked:
        raise HTTPException(
            status_code=400,
            detail="Direct bills only support CASH or UPI. CREDIT is only allowed for order-linked bills.",
        )

    order_obj: Any = None
    if data.get("order"):
        res = await db.execute(select(Order).where(Order._id == data["order"]).with_for_update())
        order_obj = res.scalar_one_or_none()
        if not order_obj:
            raise HTTPException(status_code=404, detail="Order not found")
        if order_obj.bill:
            raise HTTPException(status_code=400, detail="Order is already billed")
    elif data.get("eventOrder"):
        res = await db.execute(select(EventOrder).where(EventOrder._id == data["eventOrder"]).with_for_update())
        order_obj = res.scalar_one_or_none()
        if not order_obj:
            raise HTTPException(status_code=404, detail="Event order not found")
        if order_obj.bill:
            raise HTTPException(status_code=400, detail="Event order is already billed")
    elif data.get("xeroxOrder"):
        res = await db.execute(select(XeroxOrder).where(XeroxOrder._id == data["xeroxOrder"]).with_for_update())
        order_obj = res.scalar_one_or_none()
        if not order_obj:
            raise HTTPException(status_code=404, detail="Xerox order not found")
        if order_obj.bill:
            raise HTTPException(status_code=400, detail="Xerox order is already billed")

    dept_obj: Department | None = None
    if data.get("department"):
        res = await db.execute(select(Department).where(Department.id == data["department"]).with_for_update())
        dept_obj = res.scalar_one_or_none()
        if not dept_obj and data["paymentMethod"] == "CREDIT" and not is_linked:
            raise HTTPException(status_code=404, detail="Department not found")

    creator_res = await db.execute(select(User).where(User.id == created_by))
    creator_user = creator_res.scalar_one_or_none()
    if order_obj and creator_user and creator_user.role != "super_admin":
        if order_obj.shop and creator_user.shop and str(order_obj.shop) != str(creator_user.shop):
            raise HTTPException(status_code=403, detail="This order belongs to another shop")

    raw_items = data["items"]
    await adjust_stock_for_bill(db, [], raw_items)

    if data["paymentMethod"] == "CREDIT":
        status = "UNPAID"
        approval_status = "approved" if is_linked else "pending"
    else:
        status = "PAID"
        approval_status = "approved"

    branch = data.get("branch") or (dept_obj.branch if dept_obj else None)
    shop = data.get("shop") or (creator_user.shop if creator_user else None)

    subtotal = sum(float(i["quantity"]) * float(i["price"]) for i in raw_items)
    discount = float(data.get("discount") or 0.0)
    tax = float(data.get("tax") or 0.0)
    total = subtotal - discount + tax

    bill = Bill(
        code=await _generate_bill_code(db),
        subtotal=subtotal,
        discount=discount,
        tax=tax,
        total=total,
        paymentMethod=data["paymentMethod"],
        status=status,
        approvalStatus=approval_status,
        remarks=data.get("remarks"),
        branch=branch,
        department=data.get("department"),
        shop=shop,
        order=data.get("order"),
        eventOrder=data.get("eventOrder"),
        xeroxOrder=data.get("xeroxOrder"),
        createdBy=created_by,
    )
    db.add(bill)
    await db.flush()

    for i in raw_items:
        qty = int(i["quantity"])
        price = float(i["price"])
        db.add(
            BillItem(
                type=i["type"],
                item=i["item"],
                name=i["name"],
                quantity=qty,
                price=price,
                total=qty * price,
                bill=bill.id,
            )
        )

    if data["paymentMethod"] == "CREDIT" and dept_obj and not is_linked and approval_status == "approved":
        dept_obj.outstandingCredit = (dept_obj.outstandingCredit or 0.0) + total
        await apply_credit_balance(db, dept_obj)

    if order_obj:
        if not order_obj.shop and shop:
            order_obj.shop = shop
        order_obj.bill = bill.id
        order_obj.status = "ready_for_pickup"

    await db.commit()
    await db.refresh(bill)
    return await enhance_bill(db, bill)


async def approve_credit_bill(
    db: AsyncSession, bill_id: str, user_id: str, remarks: str | None = None
) -> dict[str, Any] | None:
    res = await db.execute(select(Bill).where(Bill.id == bill_id).with_for_update())
    bill = res.scalar_one_or_none()
    if not bill:
        return None
    if bill.paymentMethod != "CREDIT" or bill.approvalStatus != "pending":
        raise HTTPException(status_code=400, detail="Bill is not a pending CREDIT bill")

    bill.approvalStatus = "approved"
    bill.approvedBy = user_id
    bill.approvedAt = _utcnow()
    if remarks:
        bill.remarks = remarks

    if bill.department and not bill.order and not bill.eventOrder and not bill.xeroxOrder:
        d_res = await db.execute(select(Department).where(Department.id == bill.department).with_for_update())
        dept = d_res.scalar_one_or_none()
        if not dept:
            raise HTTPException(status_code=404, detail="Department not found")
        dept.outstandingCredit = (dept.outstandingCredit or 0.0) + bill.total
        await apply_credit_balance(db, dept)

    await db.commit()
    await db.refresh(bill)
    return await enhance_bill(db, bill)


async def reject_credit_bill(
    db: AsyncSession, bill_id: str, user_id: str, remarks: str | None = None
) -> dict[str, Any] | None:
    res = await db.execute(select(Bill).where(Bill.id == bill_id))
    bill = res.scalar_one_or_none()
    if not bill:
        return None
    if bill.paymentMethod != "CREDIT" or bill.approvalStatus != "pending":
        raise HTTPException(status_code=400, detail="Bill is not a pending CREDIT bill")

    bill.approvalStatus = "rejected"
    bill.approvedBy = user_id
    bill.approvedAt = _utcnow()
    if remarks:
        bill.remarks = remarks

    await db.commit()
    await db.refresh(bill)
    return await enhance_bill(db, bill)


async def get_all_bills(
    db: AsyncSession,
    user: dict[str, Any],
    *,
    page: int = 1,
    limit: int = 10,
    full: bool = False,
    search: str | None = None,
    sort_by: str = "createdAt",
    sort_order: str = "desc",
    status: str | None = None,
    payment_method: str | None = None,
    department: str | None = None,
    branch: str | None = None,
    created_by: str | None = None,
    deleted: bool = False,
) -> dict[str, Any]:
    role = user.get("role")
    stmt = select(Bill)
    count_stmt = select(func.count()).select_from(Bill)

    if role != "super_admin":
        stmt = stmt.where(Bill.deleted == False)
        count_stmt = count_stmt.where(Bill.deleted == False)
    else:
        stmt = stmt.where(Bill.deleted == deleted)
        count_stmt = count_stmt.where(Bill.deleted == deleted)

    if role == "department_admin":
        dept_id = user.get("department") or "__NONE__"
        cond = (Bill.department == dept_id) & (Bill.paymentMethod == "CREDIT")
        stmt = stmt.where(cond)
        count_stmt = count_stmt.where(cond)
    elif role in ("branch_admin", "manager"):
        branch_id = user.get("branch")
        if branch_id:
            d_res = await db.execute(select(Department.id).where(Department.branch == branch_id))
            dept_ids = [r for r in d_res.scalars()]
            or_conds = [Bill.branch == branch_id]
            if dept_ids:
                or_conds.append(Bill.department.in_(dept_ids))
            cond = (Bill.paymentMethod == "CREDIT") & or_(*or_conds)
        else:
            cond = (Bill.branch == "__NONE__") & (Bill.paymentMethod == "CREDIT")
        stmt = stmt.where(cond)
        count_stmt = count_stmt.where(cond)
    elif role == "shop_admin":
        shop_id = user.get("shop") or "__NONE__"
        stmt = stmt.where(Bill.shop == shop_id)
        count_stmt = count_stmt.where(Bill.shop == shop_id)
        if department:
            stmt = stmt.where(Bill.department == department)
            count_stmt = count_stmt.where(Bill.department == department)
        if branch:
            stmt = stmt.where(Bill.branch == branch)
            count_stmt = count_stmt.where(Bill.branch == branch)
        if payment_method:
            stmt = stmt.where(Bill.paymentMethod == payment_method)
            count_stmt = count_stmt.where(Bill.paymentMethod == payment_method)
    elif role == "staff":
        staff_id = str(user.get("id") or "__NONE__")
        stmt = stmt.where(Bill.createdBy == staff_id)
        count_stmt = count_stmt.where(Bill.createdBy == staff_id)
        if user.get("branch"):
            stmt = stmt.where(Bill.branch == str(user["branch"]))
            count_stmt = count_stmt.where(Bill.branch == str(user["branch"]))
        if department:
            stmt = stmt.where(Bill.department == department)
            count_stmt = count_stmt.where(Bill.department == department)
        if payment_method:
            stmt = stmt.where(Bill.paymentMethod == payment_method)
            count_stmt = count_stmt.where(Bill.paymentMethod == payment_method)
    else:
        if department:
            stmt = stmt.where(Bill.department == department)
            count_stmt = count_stmt.where(Bill.department == department)
        if branch:
            stmt = stmt.where(Bill.branch == branch)
            count_stmt = count_stmt.where(Bill.branch == branch)
        if payment_method:
            stmt = stmt.where(Bill.paymentMethod == payment_method)
            count_stmt = count_stmt.where(Bill.paymentMethod == payment_method)

    if status:
        stmt = stmt.where(Bill.status == status)
        count_stmt = count_stmt.where(Bill.status == status)
    if created_by:
        stmt = stmt.where(Bill.createdBy == created_by)
        count_stmt = count_stmt.where(Bill.createdBy == created_by)
    if search:
        cleaned = search.strip()
        if cleaned:
            pattern = f"%{_escape_like(cleaned)}%"
            stmt = stmt.where(Bill.code.ilike(pattern, escape="\\"))
            count_stmt = count_stmt.where(Bill.code.ilike(pattern, escape="\\"))

    allowed_sort = {
        "createdAt": Bill.createdAt,
        "total": Bill.total,
        "status": Bill.status,
        "code": Bill.code,
        "paymentMethod": Bill.paymentMethod,
    }
    sort_col = allowed_sort.get(sort_by, Bill.createdAt)
    stmt = stmt.order_by(sort_col.asc() if sort_order.lower() == "asc" else sort_col.desc())
    if full:
        stmt = stmt.limit(5000)
    else:
        stmt = stmt.offset((page - 1) * limit).limit(limit)

    total = (await db.execute(count_stmt)).scalar() or 0
    rows = list((await db.execute(stmt)).scalars())
    return {
        "data": await enhance_bills(db, rows),
        "total": total,
        "page": 1 if full else page,
        "limit": max(total, 1) if full else limit,
    }


async def get_bill_by_id(db: AsyncSession, bill_id: str) -> dict[str, Any] | None:
    res = await db.execute(select(Bill).where(Bill.id == bill_id))
    bill = res.scalar_one_or_none()
    if not bill:
        return None
    return await enhance_bill(db, bill)


async def get_bills_by_department(
    db: AsyncSession,
    department_id: str,
    role: str | None = None,
) -> dict[str, Any]:
    stmt = select(Bill).where(Bill.department == department_id, Bill.status == "UNPAID")
    if role != "super_admin":
        stmt = stmt.where(Bill.deleted == False)
    stmt = stmt.order_by(Bill.createdAt.desc())
    rows = list((await db.execute(stmt)).scalars())
    return {
        "data": await enhance_bills(db, rows),
        "total": len(rows),
        "page": 1,
        "limit": max(len(rows), 1),
    }


async def update_bill(db: AsyncSession, bill_id: str, data: dict[str, Any]) -> dict[str, Any] | None:
    res = await db.execute(select(Bill).where(Bill.id == bill_id).with_for_update())
    bill = res.scalar_one_or_none()
    if not bill:
        return None

    old_status = bill.status
    old_items_res = await db.execute(select(BillItem).where(BillItem.bill == bill.id))
    old_items = [_serialize_bill_item(i) for i in old_items_res.scalars()]

    new_items = data.pop("items", None)
    if new_items is not None:
        await adjust_stock_for_bill(db, old_items, new_items)
        await db.execute(delete(BillItem).where(BillItem.bill == bill.id))
        subtotal = 0.0
        for i in new_items:
            qty = int(i["quantity"])
            price = float(i["price"])
            line_total = qty * price
            subtotal += line_total
            db.add(
                BillItem(
                    type=i["type"],
                    item=i["item"],
                    name=i["name"],
                    quantity=qty,
                    price=price,
                    total=line_total,
                    bill=bill.id,
                )
            )
        bill.subtotal = subtotal

    for k, v in data.items():
        if hasattr(bill, k):
            setattr(bill, k, v)

    bill.total = (bill.subtotal or 0.0) - (bill.discount or 0.0) + (bill.tax or 0.0)

    if bill.paymentMethod == "CREDIT" and bill.department and old_status != bill.status:
        d_res = await db.execute(select(Department).where(Department.id == bill.department).with_for_update())
        dept = d_res.scalar_one_or_none()
        if dept:
            if old_status != "PAID" and bill.status == "PAID":
                dept.outstandingCredit = max(0.0, (dept.outstandingCredit or 0.0) - (bill.total or 0.0))
                now = _utcnow()
                import json
                await db.execute(
                    text(
                        'INSERT INTO "CreditPayment" '
                        '(_id, amount, "paymentMethod", date, remarks, department, "paidBy", bills, "createdAt", "updatedAt") '
                        "VALUES (:id, :amount, :pm, :date, :remarks, :dept, :paid_by, CAST(:bills AS jsonb), :now, :now)"
                    ),
                    {
                        "id": str(uuid.uuid4()),
                        "amount": bill.total or 0.0,
                        "pm": "CASH",
                        "date": now,
                        "remarks": f"Cleared via Bill {bill.code or bill.id}",
                        "dept": str(bill.department),
                        "paid_by": str(bill.createdBy or ""),
                        "bills": json.dumps([bill.id]),
                        "now": now,
                    },
                )
            elif old_status == "PAID" and bill.status != "PAID":
                dept.outstandingCredit = (dept.outstandingCredit or 0.0) + (bill.total or 0.0)

    await db.commit()
    await db.refresh(bill)
    return await enhance_bill(db, bill)


async def remove_bill(db: AsyncSession, bill_id: str) -> dict[str, Any] | None:
    res = await db.execute(select(Bill).where(Bill.id == bill_id))
    bill = res.scalar_one_or_none()
    if not bill:
        return None
    if not bill.deleted:
        items_res = await db.execute(select(BillItem).where(BillItem.bill == bill.id))
        await adjust_stock_for_bill(db, [_serialize_bill_item(i) for i in items_res.scalars()], [])
    bill.deleted = True
    bill.deletedAt = _utcnow()
    await db.commit()
    await db.refresh(bill)
    return await enhance_bill(db, bill)


async def retrieve_bill(db: AsyncSession, bill_id: str) -> dict[str, Any] | None:
    res = await db.execute(select(Bill).where(Bill.id == bill_id))
    bill = res.scalar_one_or_none()
    if not bill:
        return None
    if bill.deleted:
        items_res = await db.execute(select(BillItem).where(BillItem.bill == bill.id))
        await adjust_stock_for_bill(db, [], [_serialize_bill_item(i) for i in items_res.scalars()])
    bill.deleted = False
    bill.deletedAt = None
    await db.commit()
    await db.refresh(bill)
    return await enhance_bill(db, bill)


async def erase_bill(db: AsyncSession, bill_id: str) -> dict[str, Any] | None:
    res = await db.execute(select(Bill).where(Bill.id == bill_id))
    bill = res.scalar_one_or_none()
    if not bill:
        return None
    items_res = await db.execute(select(BillItem).where(BillItem.bill == bill.id))
    items_data = [_serialize_bill_item(i) for i in items_res.scalars()]
    if not bill.deleted:
        await adjust_stock_for_bill(db, items_data, [])
    payload = await enhance_bill(db, bill)
    await db.execute(delete(BillItem).where(BillItem.bill == bill.id))
    await db.delete(bill)
    await db.commit()
    return payload


async def set_bill_active_status(db: AsyncSession, bill_id: str, active: bool) -> dict[str, Any] | None:
    res = await db.execute(select(Bill).where(Bill.id == bill_id))
    bill = res.scalar_one_or_none()
    if not bill:
        return None
    bill.deleted = not active
    bill.deletedAt = None if active else _utcnow()
    await db.commit()
    await db.refresh(bill)
    return await enhance_bill(db, bill)


async def get_department_bill_report(
    db: AsyncSession,
    department_id: str,
    *,
    from_date: str | None = None,
    to_date: str | None = None,
    status: str | None = None,
) -> dict[str, Any]:
    d_res = await db.execute(select(Department).where(Department.id == department_id))
    dept = d_res.scalar_one_or_none()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")

    branch_obj = None
    if dept.branch:
        b_res = await db.execute(select(Branch).where(Branch.id == str(dept.branch)))
        b = b_res.scalar_one_or_none()
        if b:
            branch_obj = {"_id": b.id, "name": b.name, "code": b.code}

    order_res = await db.execute(select(Order._id).where(Order.department == department_id))
    dept_order_ids = list(order_res.scalars())
    eo_res = await db.execute(select(EventOrder._id).where(EventOrder.department == department_id))
    dept_eo_ids = list(eo_res.scalars())
    xo_res = await db.execute(select(XeroxOrder._id).where(XeroxOrder.department == department_id))
    dept_xo_ids = list(xo_res.scalars())

    or_conds = [Bill.department == department_id]
    if dept_order_ids:
        or_conds.append(Bill.order.in_(dept_order_ids))
    if dept_eo_ids:
        or_conds.append(Bill.eventOrder.in_(dept_eo_ids))
    if dept_xo_ids:
        or_conds.append(Bill.xeroxOrder.in_(dept_xo_ids))

    stmt = select(Bill).where(Bill.deleted == False, or_(*or_conds))
    if status and status != "ALL":
        stmt = stmt.where(Bill.status == status)
    if from_date:
        try:
            dt_from = datetime.fromisoformat(from_date.replace("Z", ""))
            if dt_from.tzinfo is not None:
                dt_from = dt_from.astimezone(timezone.utc).replace(tzinfo=None)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid from date: {from_date}")
        stmt = stmt.where(Bill.createdAt >= dt_from)
    if to_date:
        try:
            dt_to = datetime.fromisoformat(to_date.replace("Z", ""))
            if dt_to.tzinfo is not None:
                dt_to = dt_to.astimezone(timezone.utc).replace(tzinfo=None)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid to date: {to_date}")
        stmt = stmt.where(Bill.createdAt <= dt_to)
    stmt = stmt.order_by(Bill.createdAt.desc())

    bills = list((await db.execute(stmt)).scalars())
    enhanced = await enhance_bills(db, bills)

    paid_count = paid_total = unpaid_count = unpaid_total = 0
    total_amount = total_subtotal = total_discount = total_tax = total_items_count = 0
    shop_map: dict[str, dict[str, Any]] = {}
    item_map: dict[str, dict[str, Any]] = {}
    mapped_bills = []

    for b in enhanced:
        is_paid = b["status"] == "PAID"
        if is_paid:
            paid_count += 1
            paid_total += b["total"]
        else:
            unpaid_count += 1
            unpaid_total += b["total"]
        total_amount += b["total"]
        total_subtotal += b["subtotal"]
        total_discount += b["discount"]
        total_tax += b["tax"]

        shop_val = b.get("shop")
        shop_name = shop_val.get("name") if isinstance(shop_val, dict) else "Central Xerox Store"
        shop_id = shop_val.get("_id") if isinstance(shop_val, dict) else "default-shop"

        bill_qty = 0
        for item in b["items"]:
            qty = item.get("quantity") or 1
            bill_qty += qty
            total_items_count += qty
            key = f"{item['name']}-{item['type']}"
            if key not in item_map:
                item_map[key] = {
                    "name": item.get("name") or "Service Item",
                    "type": "Product" if item["type"] == "InventoryProduct" else "Service",
                    "totalQuantity": 0,
                    "totalAmount": 0.0,
                    "billCount": 0,
                }
            item_map[key]["totalQuantity"] += qty
            item_map[key]["totalAmount"] += item.get("total") or qty * item.get("price", 0)
            item_map[key]["billCount"] += 1

        if shop_id not in shop_map:
            shop_map[shop_id] = {
                "shopId": shop_id,
                "shopName": shop_name,
                "billsCount": 0,
                "itemsCount": 0,
                "paidBillsCount": 0,
                "paidAmount": 0.0,
                "unpaidBillsCount": 0,
                "unpaidAmount": 0.0,
                "totalAmount": 0.0,
            }
        sm = shop_map[shop_id]
        sm["billsCount"] += 1
        sm["itemsCount"] += bill_qty
        if is_paid:
            sm["paidBillsCount"] += 1
            sm["paidAmount"] += b["total"]
        else:
            sm["unpaidBillsCount"] += 1
            sm["unpaidAmount"] += b["total"]
        sm["totalAmount"] += b["total"]

        mapped_bills.append(
            {
                "_id": b["_id"],
                "code": b["code"],
                "createdAt": b["createdAt"],
                "shopName": shop_name,
                "status": b["status"],
                "paymentMethod": b["paymentMethod"],
                "subtotal": b["subtotal"],
                "discount": b["discount"],
                "tax": b["tax"],
                "total": b["total"],
                "itemsCount": bill_qty,
                "items": b["items"],
            }
        )

    return {
        "department": {
            "_id": dept.id,
            "name": dept.name,
            "code": dept.code,
            "creditBalance": dept.creditBalance or 0.0,
            "outstandingCredit": dept.outstandingCredit or 0.0,
            "branch": branch_obj,
        },
        "filters": {"from": from_date, "to": to_date, "status": status or "ALL"},
        "summary": {
            "totalBills": len(bills),
            "paidBillsCount": paid_count,
            "paidBillsTotal": paid_total,
            "unpaidBillsCount": unpaid_count,
            "unpaidBillsTotal": unpaid_total,
            "totalAmount": total_amount,
            "totalSubtotal": total_subtotal,
            "totalDiscount": total_discount,
            "totalTax": total_tax,
            "totalItemsCount": total_items_count,
        },
        "shopBreakdown": sorted(shop_map.values(), key=lambda x: x["totalAmount"], reverse=True),
        "itemBreakdown": sorted(item_map.values(), key=lambda x: x["totalAmount"], reverse=True),
        "bills": mapped_bills,
    }
