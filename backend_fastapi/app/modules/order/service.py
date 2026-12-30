from datetime import datetime, timedelta, timezone
from typing import Any
import uuid
from fastapi import HTTPException
from sqlalchemy import false, or_, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.utils.pagination import paginate_query
from app.modules.branch.models import Branch
from app.modules.department.models import Department
from app.modules.department.service import apply_credit_balance
from app.modules.order.models import EventOrder, Order, XeroxOrder
from app.modules.shop.models import Shop
from app.modules.user.models import User

OrderModelType = type[Order] | type[EventOrder] | type[XeroxOrder]


async def _next_order_code(db: AsyncSession, model_cls: OrderModelType) -> str:
    if model_cls is EventOrder:
        key, prefix = "event_order", "EVO-"
    elif model_cls is XeroxOrder:
        key, prefix = "xerox_order", "XO-"
    else:
        key, prefix = "order", "ORD-"

    for _ in range(10):
        seq = (
            await db.execute(
                text(
                    'INSERT INTO "Counter" ("_id", "key", "value") VALUES (:id, :key, 1) '
                    'ON CONFLICT ("key") DO UPDATE SET "value" = "Counter"."value" + 1 '
                    'RETURNING "value"'
                ),
                {"id": str(uuid.uuid4()), "key": key},
            )
        ).scalar_one()
        candidate = f"{prefix}{int(seq):04d}"
        exists = (
            await db.execute(select(model_cls._id).where(model_cls.code == candidate))
        ).scalar_one_or_none()
        if not exists:
            return candidate
    return f"{prefix}{uuid.uuid4().hex[:6].upper()}"


def _normalize_items_totals(items: list[dict[str, Any]] | None) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for raw in items or []:
        if not isinstance(raw, dict):
            continue
        item = dict(raw)
        qty = float(item.get("quantity") or 0)
        price = float(item.get("price") or 0)
        item["total"] = round(qty * price, 2)
        out.append(item)
    return out


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _to_naive_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is not None:
        return dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


def _serialize_order(o: Any) -> dict[str, Any]:
    data: dict[str, Any] = {
        "_id": o._id,
        "id": o._id,
        "code": o.code,
        "department": o.department,
        "branch": o.branch,
        "shop": o.shop,
        "createdBy": o.createdBy,
        "bill": o.bill,
        "purpose": o.purpose,
        "attachmentEmail": o.attachmentEmail,
        "managementAmount": o.managementAmount,
        "self_supports": o.self_supports or [],
        "items": o.items or [],
        "proofs": o.proofs or [],
        "status": o.status,
        "branchAdminApproval": o.branchAdminApproval or {"status": "pending"},
        "superAdminApproval": o.superAdminApproval or {"status": "pending"},
        "approvalHistory": o.approvalHistory or [],
        "deleted": o.deleted,
        "deletedAt": o.deletedAt.isoformat() if o.deletedAt else None,
        "createdAt": o.createdAt.isoformat() if o.createdAt else None,
        "updatedAt": o.updatedAt.isoformat() if o.updatedAt else None,
    }
    if hasattr(o, "orderType"):
        data["orderType"] = o.orderType
    if hasattr(o, "eventName"):
        data["eventName"] = o.eventName
    if hasattr(o, "eventDate"):
        data["eventDate"] = o.eventDate.isoformat() if o.eventDate else None
    if hasattr(o, "approvedReferralNumber"):
        data["approvedReferralNumber"] = o.approvedReferralNumber
    if hasattr(o, "approvedDate"):
        data["approvedDate"] = o.approvedDate.isoformat() if o.approvedDate else None
    return data


async def enhance_orders(db: AsyncSession, orders: list[Any]) -> list[dict[str, Any]]:
    if not orders:
        return []

    branch_ids = {o.branch for o in orders if o.branch}
    dept_ids = {o.department for o in orders if o.department}
    shop_ids = {o.shop for o in orders if o.shop}
    user_ids = {o.createdBy for o in orders if o.createdBy}

    branches = {}
    if branch_ids:
        res = await db.execute(select(Branch).where(Branch.id.in_(branch_ids)))
        branches = {b.id: {"_id": b.id, "id": b.id, "name": b.name, "code": b.code} for b in res.scalars()}

    depts = {}
    if dept_ids:
        res = await db.execute(select(Department).where(Department.id.in_(dept_ids)))
        depts = {d.id: {"_id": d.id, "id": d.id, "name": d.name, "code": d.code} for d in res.scalars()}

    shops = {}
    if shop_ids:
        res = await db.execute(select(Shop).where(Shop.id.in_(shop_ids)))
        shops = {s.id: {"_id": s.id, "id": s.id, "name": s.name, "code": s.code} for s in res.scalars()}

    users = {}
    if user_ids:
        res = await db.execute(select(User).where(User.id.in_(user_ids)))
        users = {
            u.id: {"_id": u.id, "id": u.id, "name": u.name, "email": u.email, "role": u.role}
            for u in res.scalars()
        }

    result = []
    for o in orders:
        d = _serialize_order(o)
        if o.branch in branches:
            d["branch"] = branches[o.branch]
        if o.department in depts:
            d["department"] = depts[o.department]
        if o.shop and o.shop in shops:
            d["shop"] = shops[o.shop]
        if o.createdBy in users:
            d["createdBy"] = users[o.createdBy]
        result.append(d)
    return result


async def enhance_order(db: AsyncSession, order: Any) -> dict[str, Any]:
    return (await enhance_orders(db, [order]))[0]


async def create_order(
    db: AsyncSession,
    data: dict[str, Any],
    created_by: str,
    model_cls: OrderModelType = Order,
) -> dict[str, Any]:
    user_res = await db.execute(select(User).where(User.id == created_by))
    user_obj = user_res.scalar_one_or_none()
    if not user_obj:
        raise HTTPException(status_code=404, detail="User not found")

    if user_obj.role == "super_admin":
        branch = data.get("branch") or user_obj.branch
        department = data.get("department") or user_obj.department
    elif user_obj.role == "department_admin":
        branch = user_obj.branch
        department = user_obj.department
    else:
        branch = user_obj.branch or data.get("branch")
        department = user_obj.department or data.get("department")

    if user_obj.role == "super_admin" and (not branch or not department):
        dept_res = await db.execute(
            select(Department).where(Department.active == True, Department.deleted == False).limit(1)
        )
        first_dept = dept_res.scalar_one_or_none()
        if first_dept:
            if not branch:
                branch = first_dept.branch
            if not department:
                department = first_dept.id

    if not branch or not department:
        raise HTTPException(
            status_code=400,
            detail="Could not resolve branch or department for the order creator.",
        )

    kwargs: dict[str, Any] = {
        "shop": data.get("shop"),
        "purpose": data.get("purpose"),
        "attachmentEmail": data.get("attachmentEmail"),
        "managementAmount": data.get("managementAmount"),
        "self_supports": data.get("self_supports") or [],
        "items": _normalize_items_totals(data.get("items") or []),
        "proofs": data.get("proofs") or [],
        "status": "draft",
        "branchAdminApproval": {"status": "pending"},
        "superAdminApproval": {"status": "pending"},
        "branch": branch,
        "department": department,
        "createdBy": created_by,
        "approvalHistory": [
            {
                "status": "draft",
                "approver": created_by,
                "date": _utcnow().isoformat(),
                "remarks": "Order draft created",
            }
        ],
    }

    if hasattr(model_cls, "orderType"):
        if not data.get("orderType"):
            raise HTTPException(status_code=422, detail="orderType is required")
        kwargs["orderType"] = data["orderType"]
    if hasattr(model_cls, "eventName"):
        kwargs["eventName"] = data.get("eventName")
    if hasattr(model_cls, "eventDate"):
        kwargs["eventDate"] = _to_naive_utc(data.get("eventDate"))
    if hasattr(model_cls, "approvedReferralNumber"):
        kwargs["approvedReferralNumber"] = data.get("approvedReferralNumber")
    if hasattr(model_cls, "approvedDate"):
        kwargs["approvedDate"] = _to_naive_utc(data.get("approvedDate"))

    order = model_cls(**kwargs)
    db.add(order)
    await db.commit()
    await db.refresh(order)
    return await enhance_order(db, order)


async def get_all_orders(
    db: AsyncSession,
    model_cls: OrderModelType = Order,
    *,
    page: int = 1,
    limit: int = 10,
    full: bool = False,
    search: str | None = None,
    sort_by: str = "createdAt",
    sort_order: str = "desc",
    order_type: str | None = None,
    department: str | None = None,
    branch: str | None = None,
    shop: str | None = None,
    shop_or_unassigned: str | None = None,
    created_by: str | None = None,
    status: str | None = None,
    deleted: bool = False,
) -> dict[str, Any]:
    filters: dict[str, Any] = {}
    if order_type and hasattr(model_cls, "orderType"):
        filters["orderType"] = order_type
    if department:
        filters["department"] = department
    if branch:
        filters["branch"] = branch
    if shop:
        filters["shop"] = shop
    if created_by:
        filters["createdBy"] = created_by
    if status:
        filters["status"] = status
    if deleted:
        filters["deleted"] = True

    extra_conditions: list[Any] = []
    if shop_or_unassigned:
        if shop_or_unassigned == "__none__":
            extra_conditions.append(false())
        else:
            extra_conditions.append(
                or_(model_cls.shop == shop_or_unassigned, model_cls.shop.is_(None))
            )
            extra_conditions.append(model_cls.status.notin_(["draft", "rejected"]))
            extra_conditions.append(
                or_(
                    model_cls.status != "pending",
                    model_cls.branchAdminApproval["status"].as_string() == "approved",
                    model_cls.superAdminApproval["status"].as_string() == "approved",
                )
            )

    searchable = ["code", "purpose", "attachmentEmail"]
    if hasattr(model_cls, "eventName"):
        searchable.append("eventName")
    if hasattr(model_cls, "approvedReferralNumber"):
        searchable.append("approvedReferralNumber")

    items, total = await paginate_query(
        db,
        model_cls,
        page=page,
        limit=limit,
        full=full,
        search=search,
        searchable_fields=searchable,
        filters=filters,
        extra_conditions=extra_conditions,
        sort_by=sort_by,
        order=sort_order,
        include_deleted=deleted,
    )
    eff_limit = max(total, 1) if full else limit
    eff_page = 1 if full else page
    return {
        "data": await enhance_orders(db, items),
        "total": total,
        "page": eff_page,
        "limit": eff_limit,
        "totalPages": 1 if full else max(1, (total + limit - 1) // limit),
    }


async def get_order_by_id(
    db: AsyncSession, order_id: str, model_cls: OrderModelType = Order
) -> dict[str, Any] | None:
    res = await db.execute(select(model_cls).where(model_cls._id == order_id))
    order = res.scalar_one_or_none()
    if not order:
        return None
    return await enhance_order(db, order)


async def update_order(
    db: AsyncSession, order_id: str, data: dict[str, Any], model_cls: OrderModelType = Order
) -> dict[str, Any] | None:
    res = await db.execute(select(model_cls).where(model_cls._id == order_id))
    order = res.scalar_one_or_none()
    if not order:
        return None

    for protected_key in (
        "status",
        "branchAdminApproval",
        "superAdminApproval",
        "approvalHistory",
        "createdBy",
        "branch",
        "department",
    ):
        data.pop(protected_key, None)
    for key, value in data.items():
        if key in ("eventDate", "approvedDate"):
            value = _to_naive_utc(value)
        elif key == "items" and value is not None:
            value = _normalize_items_totals(value)
        if hasattr(order, key):
            setattr(order, key, value)

    await db.commit()
    await db.refresh(order)
    return await enhance_order(db, order)


async def remove_order(
    db: AsyncSession, order_id: str, model_cls: OrderModelType = Order
) -> dict[str, Any] | None:
    res = await db.execute(select(model_cls).where(model_cls._id == order_id))
    order = res.scalar_one_or_none()
    if not order:
        return None
    order.deleted = True
    order.deletedAt = _utcnow()
    await db.commit()
    await db.refresh(order)
    return await enhance_order(db, order)


async def retrieve_order(
    db: AsyncSession, order_id: str, model_cls: OrderModelType = Order
) -> dict[str, Any] | None:
    res = await db.execute(select(model_cls).where(model_cls._id == order_id))
    order = res.scalar_one_or_none()
    if not order:
        return None
    order.deleted = False
    order.deletedAt = None
    await db.commit()
    await db.refresh(order)
    return await enhance_order(db, order)


async def erase_order(
    db: AsyncSession, order_id: str, model_cls: OrderModelType = Order
) -> dict[str, Any] | None:
    res = await db.execute(select(model_cls).where(model_cls._id == order_id))
    order = res.scalar_one_or_none()
    if not order:
        return None
    data = await enhance_order(db, order)
    await db.delete(order)
    await db.commit()
    return data


async def submit_order(
    db: AsyncSession, order_id: str, user_id: str, model_cls: OrderModelType = Order
) -> dict[str, Any] | None:
    res = await db.execute(select(model_cls).where(model_cls._id == order_id))
    order = res.scalar_one_or_none()
    if not order:
        return None

    if order.status != "draft":
        raise HTTPException(status_code=400, detail="Order is not in draft status")

    event_date = getattr(order, "eventDate", None)
    if event_date:
        min_date_str = (datetime.now(timezone.utc) + timedelta(hours=72)).strftime("%Y-%m-%d")
        date_str = event_date.strftime("%Y-%m-%d")
        if date_str < min_date_str:
            raise HTTPException(
                status_code=400,
                detail="Order form must be submitted at least 72 hours before the event date",
            )

    items = order.items or []
    item_attachments = [
        {
            "proof": item["attachment"].get("fileData") or item["attachment"].get("proof"),
            "filename": item["attachment"].get("filename"),
            "mimetype": item["attachment"].get("mimetype"),
            "verified": False,
        }
        for item in items
        if isinstance(item, dict) and item.get("attachment")
    ]

    proofs = list(order.proofs or [])
    if not proofs and item_attachments:
        proofs = item_attachments
        order.proofs = proofs

    if not proofs and model_cls is not XeroxOrder:
        raise HTTPException(
            status_code=400,
            detail="Order cannot be submitted without at least one proof document (Image or PDF)",
        )

    if not order.code:
        order.code = await _next_order_code(db, model_cls)
    order.items = _normalize_items_totals(items)
    order.status = "pending"
    history = list(order.approvalHistory or [])
    history.append(
        {
            "status": "submitted",
            "approver": user_id,
            "date": _utcnow().isoformat(),
            "remarks": "Submitted for approval",
        }
    )
    order.approvalHistory = history

    await db.commit()
    await db.refresh(order)
    return await enhance_order(db, order)


async def branch_approve_order(
    db: AsyncSession,
    order_id: str,
    branch_admin_id: str,
    approval_data: dict[str, Any],
    model_cls: OrderModelType = Order,
) -> dict[str, Any] | None:
    res = await db.execute(select(model_cls).where(model_cls._id == order_id))
    order = res.scalar_one_or_none()
    if not order:
        return None

    if order.status in ("draft", "delivered"):
        raise HTTPException(status_code=400, detail="Order cannot be approved in its current status")

    if approval_data.get("proofs") is not None:
        order.proofs = approval_data["proofs"]
    elif approval_data.get("verifyProofs") and order.proofs:
        order.proofs = [{**p, "verified": True} for p in order.proofs]

    order.branchAdminApproval = {
        "status": approval_data["status"],
        "approver": branch_admin_id,
        "date": _utcnow().isoformat(),
        "remarks": approval_data.get("remarks") or "",
    }

    history = list(order.approvalHistory or [])
    history.append(
        {
            "status": approval_data["status"],
            "approver": branch_admin_id,
            "date": _utcnow().isoformat(),
            "remarks": approval_data.get("remarks") or "",
        }
    )
    order.approvalHistory = history

    if approval_data["status"] == "rejected":
        order.status = "rejected"

    await db.commit()
    await db.refresh(order)
    return await enhance_order(db, order)


async def super_admin_approve_order(
    db: AsyncSession,
    order_id: str,
    super_admin_id: str,
    approval_data: dict[str, Any],
    model_cls: OrderModelType = Order,
) -> dict[str, Any] | None:
    res = await db.execute(select(model_cls).where(model_cls._id == order_id))
    order = res.scalar_one_or_none()
    if not order:
        return None

    if order.status == "delivered":
        raise HTTPException(status_code=400, detail="Order is already delivered")

    if approval_data.get("proofs") is not None:
        order.proofs = approval_data["proofs"]
    elif approval_data.get("verifyProofs") and order.proofs:
        order.proofs = [{**p, "verified": True} for p in order.proofs]

    order.superAdminApproval = {
        "status": approval_data["status"],
        "approver": super_admin_id,
        "date": _utcnow().isoformat(),
        "remarks": approval_data.get("remarks") or "",
    }

    history = list(order.approvalHistory or [])
    history.append(
        {
            "status": approval_data["status"],
            "approver": super_admin_id,
            "date": _utcnow().isoformat(),
            "remarks": approval_data.get("remarks") or "",
        }
    )
    order.approvalHistory = history

    if approval_data["status"] == "rejected":
        order.status = "rejected"

    await db.commit()
    await db.refresh(order)
    return await enhance_order(db, order)


async def mark_order_in_progress(
    db: AsyncSession,
    order_id: str,
    model_cls: OrderModelType = Order,
    shop_id: str | None = None,
) -> dict[str, Any] | None:
    res = await db.execute(select(model_cls).where(model_cls._id == order_id).with_for_update())
    order = res.scalar_one_or_none()
    if not order:
        return None

    if order.status != "pending":
        raise HTTPException(status_code=400, detail="Order must be pending before it can be processed")
    branch_ok = (order.branchAdminApproval or {}).get("status") == "approved"
    super_ok = (order.superAdminApproval or {}).get("status") == "approved"
    if not (branch_ok or super_ok):
        raise HTTPException(
            status_code=400,
            detail="Order must be approved by branch admin, manager, or super admin first",
        )

    if shop_id and not order.shop:
        order.shop = shop_id
    order.status = "in_progress"
    await db.commit()
    await db.refresh(order)
    return await enhance_order(db, order)


async def mark_order_ready_for_pickup(
    db: AsyncSession, order_id: str, model_cls: OrderModelType = Order
) -> dict[str, Any] | None:
    res = await db.execute(select(model_cls).where(model_cls._id == order_id))
    order = res.scalar_one_or_none()
    if not order:
        return None

    if order.status != "in_progress":
        raise HTTPException(status_code=400, detail="Order must be in progress before it can be marked ready for pickup")

    order.status = "ready_for_pickup"
    await db.commit()
    await db.refresh(order)
    return await enhance_order(db, order)


async def mark_order_delivered(
    db: AsyncSession, order_id: str, model_cls: OrderModelType = Order
) -> dict[str, Any] | None:
    res = await db.execute(select(model_cls).where(model_cls._id == order_id).with_for_update())
    order = res.scalar_one_or_none()
    if not order:
        return None

    if order.status != "ready_for_pickup":
        raise HTTPException(status_code=400, detail="Order must be ready for pickup before it can be delivered")

    order.status = "delivered"

    if order.bill:
        bill_res = await db.execute(
            text('SELECT total, "paymentMethod", "approvalStatus" FROM "Bill" WHERE _id = :bid FOR UPDATE'),
            {"bid": order.bill},
        )
        bill_row = bill_res.first()
        if bill_row and bill_row.paymentMethod == "CREDIT" and bill_row.approvalStatus == "approved":
            dept_res = await db.execute(
                select(Department).where(Department.id == order.department).with_for_update()
            )
            dept = dept_res.scalar_one_or_none()
            if dept:
                dept.outstandingCredit = float(dept.outstandingCredit or 0) + float(bill_row.total or 0)
                await apply_credit_balance(db, dept)

    await db.commit()
    await db.refresh(order)
    return await enhance_order(db, order)


async def add_order_proofs(
    db: AsyncSession,
    order_id: str,
    proof_items: list[dict[str, Any]],
    model_cls: OrderModelType = Order,
) -> dict[str, Any] | None:
    res = await db.execute(select(model_cls).where(model_cls._id == order_id))
    order = res.scalar_one_or_none()
    if not order:
        return None

    proofs = list(order.proofs or [])
    for item in proof_items:
        proofs.append(
            {
                "proof": item["proof"],
                "filename": item.get("filename"),
                "mimetype": item.get("mimetype"),
                "verified": False,
            }
        )
    order.proofs = proofs
    await db.commit()
    await db.refresh(order)
    return await enhance_order(db, order)


async def verify_order_proof(
    db: AsyncSession,
    order_id: str,
    data: dict[str, Any],
    model_cls: OrderModelType = Order,
) -> dict[str, Any] | None:
    res = await db.execute(select(model_cls).where(model_cls._id == order_id))
    order = res.scalar_one_or_none()
    if not order:
        return None

    proofs = list(order.proofs or [])
    proof_index = data.get("proofIndex")
    proof_url = data.get("proofUrl")
    verified = bool(data.get("verified"))

    if isinstance(proof_index, int) and 0 <= proof_index < len(proofs):
        proofs[proof_index] = {**proofs[proof_index], "verified": verified}
    elif proof_url:
        proofs = [
            {**p, "verified": verified} if p.get("proof") == proof_url else p
            for p in proofs
        ]
    else:
        proofs = [{**p, "verified": verified} for p in proofs]

    order.proofs = proofs
    await db.commit()
    await db.refresh(order)
    return await enhance_order(db, order)
