import json
import uuid
from datetime import datetime, timezone
from typing import Any
from fastapi import HTTPException
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants.roles import Role
from app.core.utils.pagination import paginate_query
from app.modules.branch.models import Branch
from app.modules.department.models import Department


def serialize_department(dept: Department, branch_obj: Branch | None = None) -> dict[str, Any]:
    branch_val: Any = dept.branch
    if branch_obj is not None:
        branch_val = {
            "_id": branch_obj.id,
            "id": branch_obj.id,
            "name": branch_obj.name,
            "code": branch_obj.code,
        }
    return {
        "_id": dept.id,
        "id": dept.id,
        "name": dept.name,
        "code": dept.code,
        "branch": branch_val,
        "outstandingCredit": float(dept.outstandingCredit or 0),
        "creditBalance": float(dept.creditBalance or 0),
        "active": dept.active,
        "deleted": dept.deleted,
        "deletedAt": dept.deletedAt.isoformat() if dept.deletedAt else None,
        "createdAt": dept.createdAt.isoformat() if dept.createdAt else None,
        "updatedAt": dept.updatedAt.isoformat() if dept.updatedAt else None,
    }


async def _attach_branches(db: AsyncSession, depts: list[Department]) -> list[dict[str, Any]]:
    branch_ids = {d.branch for d in depts if d.branch}
    branch_map: dict[str, Branch] = {}
    if branch_ids:
        rows = (await db.execute(select(Branch).where(Branch.id.in_(list(branch_ids))))).scalars().all()
        branch_map = {b.id: b for b in rows}
    return [serialize_department(d, branch_map.get(d.branch) if d.branch else None) for d in depts]


async def create_department(
    db: AsyncSession, name: str, code: str, branch: str | None = None
) -> Department:
    dept = Department(name=name, code=code, branch=branch)
    db.add(dept)
    await db.commit()
    await db.refresh(dept)
    return dept


async def get_all_departments(
    db: AsyncSession,
    *,
    role: str | None,
    page: int = 1,
    limit: int = 10,
    full: bool = False,
    search: str | None = None,
    sort_by: str | None = None,
    order: str = "asc",
    branch: str | None = None,
    active: bool | None = None,
    deleted: bool | None = None,
) -> tuple[list[dict[str, Any]], int]:
    is_privileged = role in (Role.SUPER_ADMIN.value, Role.BRANCH_ADMIN.value)
    filters: dict[str, Any] = {}

    if branch:
        filters["branch"] = branch

    if not is_privileged:
        filters["active"] = True
        filters["deleted"] = False
    else:
        if active is not None:
            filters["active"] = active
        if deleted is not None:
            filters["deleted"] = deleted

    depts, total = await paginate_query(
        db,
        Department,
        page=page,
        limit=limit,
        full=full,
        search=search,
        searchable_fields=("name", "code"),
        filters=filters,
        sort_by=sort_by,
        order=order,
        default_sort="name",
        include_deleted=is_privileged and (deleted is not False),
    )
    return await _attach_branches(db, depts), total


async def get_department_by_id(db: AsyncSession, dept_id: str) -> Department | None:
    result = await db.execute(select(Department).where(Department.id == dept_id))
    return result.scalar_one_or_none()


async def update_department(
    db: AsyncSession, dept_id: str, data: dict[str, Any]
) -> Department | None:
    dept = await get_department_by_id(db, dept_id)
    if not dept:
        return None
    for key, value in data.items():
        if value is not None and hasattr(dept, key):
            setattr(dept, key, value)
    dept.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(dept)
    return dept


async def remove_department(db: AsyncSession, dept_id: str) -> Department | None:
    dept = await get_department_by_id(db, dept_id)
    if not dept:
        return None
    dept.active = False
    dept.deleted = True
    dept.deletedAt = datetime.now(timezone.utc)
    dept.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(dept)
    return dept


async def retrieve_department(db: AsyncSession, dept_id: str) -> Department | None:
    dept = await get_department_by_id(db, dept_id)
    if not dept:
        return None
    dept.active = True
    dept.deleted = False
    dept.deletedAt = None
    dept.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(dept)
    return dept


async def set_department_active_status(
    db: AsyncSession, dept_id: str, active: bool
) -> Department | None:
    dept = await get_department_by_id(db, dept_id)
    if not dept:
        return None
    dept.active = active
    if active:
        dept.deleted = False
        dept.deletedAt = None
    dept.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(dept)
    return dept


async def erase_department(db: AsyncSession, dept_id: str) -> Department | None:
    dept = await get_department_by_id(db, dept_id)
    if not dept:
        return None
    await db.delete(dept)
    await db.commit()
    return dept


async def apply_credit_balance(db: AsyncSession, dept: Department) -> None:
    """Apply advance creditBalance against the oldest approved UNPAID CREDIT bills."""
    if float(dept.creditBalance or 0) <= 0:
        return

    unpaid = (
        await db.execute(
            text(
                'SELECT "_id" AS id, total FROM "Bill" '
                'WHERE department = :dept_id AND "paymentMethod" = \'CREDIT\' '
                'AND status = \'UNPAID\' AND "approvalStatus" = \'approved\' AND deleted = false '
                'ORDER BY "createdAt" ASC FOR UPDATE'
            ),
            {"dept_id": dept.id},
        )
    ).mappings().all()

    for bill in unpaid:
        if float(dept.creditBalance or 0) <= 0:
            break
        b_total = float(bill["total"] or 0)
        if float(dept.creditBalance or 0) >= b_total:
            dept.creditBalance = float(dept.creditBalance or 0) - b_total
            dept.outstandingCredit = max(0.0, float(dept.outstandingCredit or 0) - b_total)
            await db.execute(
                text('UPDATE "Bill" SET status = \'PAID\' WHERE "_id" = :id'),
                {"id": bill["id"]},
            )
        else:
            break

    # If leftover outstandingCredit still exists without matching unpaid bill rows, reconcile safely
    if not unpaid and float(dept.creditBalance or 0) > 0 and float(dept.outstandingCredit or 0) > 0:
        deduct = min(float(dept.creditBalance), float(dept.outstandingCredit))
        dept.creditBalance = float(dept.creditBalance) - deduct
        dept.outstandingCredit = float(dept.outstandingCredit) - deduct


async def clear_credit(
    db: AsyncSession,
    dept_id: str,
    user_id: str,
    *,
    bill_ids: list[str] | None,
    amount: float,
    payment_method: str,
    other_payment_method: str | None = None,
    remarks: str | None = None,
) -> Department | None:
    dept = (
        await db.execute(select(Department).where(Department.id == dept_id).with_for_update())
    ).scalar_one_or_none()
    if not dept:
        return None

    ids = bill_ids or []
    expected_total = 0.0

    if ids:
        rows = (
            await db.execute(
                text(
                    'SELECT "_id" AS id, code, department, "paymentMethod", status, total '
                    'FROM "Bill" WHERE "_id" = ANY(:ids) FOR UPDATE'
                ),
                {"ids": ids},
            )
        ).mappings().all()

        if len(rows) != len(ids):
            raise HTTPException(status_code=400, detail="One or more bills not found")

        for b in rows:
            if str(b["department"]) != dept_id:
                raise HTTPException(
                    status_code=400,
                    detail=f"Bill {b['code']} does not belong to this department",
                )
            if b["paymentMethod"] != "CREDIT":
                raise HTTPException(
                    status_code=400, detail=f"Bill {b['code']} is not a credit bill"
                )
            if b["status"] != "UNPAID":
                raise HTTPException(
                    status_code=400,
                    detail=f"Bill {b['code']} is already {str(b['status']).lower()}",
                )

        expected_total = sum(float(b["total"]) for b in rows)
        if amount < expected_total:
            raise HTTPException(
                status_code=400,
                detail=f"Payment amount ({amount}) cannot be less than the sum of selected bills ({expected_total})",
            )

        await db.execute(
            text('UPDATE "Bill" SET status = \'PAID\' WHERE "_id" = ANY(:ids)'),
            {"ids": ids},
        )
        dept.outstandingCredit = max(0.0, float(dept.outstandingCredit or 0) - expected_total)

    excess = amount - expected_total
    if excess > 0:
        dept.creditBalance = float(dept.creditBalance or 0) + excess

    # Apply available creditBalance against oldest approved unpaid CREDIT bills
    if float(dept.creditBalance or 0) > 0:
        unpaid = (
            await db.execute(
                text(
                    'SELECT "_id" AS id, total FROM "Bill" '
                    'WHERE department = :dept_id AND "paymentMethod" = \'CREDIT\' '
                    'AND status = \'UNPAID\' AND "approvalStatus" = \'approved\' AND deleted = false '
                    'ORDER BY "createdAt" ASC FOR UPDATE'
                ),
                {"dept_id": dept_id},
            )
        ).mappings().all()

        for bill in unpaid:
            if dept.creditBalance <= 0:
                break
            b_total = float(bill["total"])
            if dept.creditBalance >= b_total:
                dept.creditBalance -= b_total
                dept.outstandingCredit = max(0.0, float(dept.outstandingCredit or 0) - b_total)
                await db.execute(
                    text('UPDATE "Bill" SET status = \'PAID\' WHERE "_id" = :id'),
                    {"id": bill["id"]},
                )
            else:
                used = dept.creditBalance
                dept.creditBalance = 0.0
                dept.outstandingCredit = max(0.0, float(dept.outstandingCredit or 0) - used)
                break

    await db.execute(
        text(
            'INSERT INTO "CreditPayment" '
            '("_id", amount, "paymentMethod", "otherPaymentMethod", date, remarks, department, "paidBy", bills, "createdAt", "updatedAt") '
            'VALUES (:id, :amount, :pm, :opm, :dt, :remarks, :dept, :paid_by, CAST(:bills AS jsonb), :dt, :dt)'
        ),
        {
            "id": str(uuid.uuid4()),
            "amount": amount,
            "pm": payment_method,
            "opm": other_payment_method,
            "dt": datetime.now(timezone.utc).replace(tzinfo=None),
            "remarks": remarks,
            "dept": dept_id,
            "paid_by": user_id,
            "bills": json.dumps(ids),
        },
    )

    dept.updatedAt = datetime.now(timezone.utc).replace(tzinfo=None)
    await db.commit()
    await db.refresh(dept)
    return dept
