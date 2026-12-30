"""Comprehensive RBAC, multi-tenant isolation, cross-tenant IDOR,
shop_admin order visibility, and mass-assignment prevention tests.
"""

from __future__ import annotations

import uuid

import httpx
from sqlalchemy import delete

from app.config.database import AsyncSessionLocal
from app.main import app
from app.modules.branch.models import Branch
from app.modules.department.models import Department
from app.modules.order.models import Order
from app.modules.shop.models import Shop
from tests.helpers import get_active_user_id, run_async, temp_user_token


def _client() -> httpx.AsyncClient:
    return httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    )


def test_staff_blocked_from_bills_orders_and_credits():
    async def _test():
        async with temp_user_token("staff") as token:
            headers = {"Authorization": f"Bearer {token}"}
            async with _client() as client:
                for path in (
                    "/api/v1/bills",
                    "/api/v1/orders",
                    "/api/v1/event-orders",
                    "/api/v1/xerox-orders",
                ):
                    r = await client.get(path, headers=headers)
                    assert r.status_code == 403, f"Expected 403 for staff on GET {path}, got {r.status_code}"
                # staff also cannot write credits
                r_cred = await client.post("/api/v1/credits", json={"department": "d1", "amount": 10}, headers=headers)
                assert r_cred.status_code == 403

    run_async(_test())


def test_catalog_writes_staff_only_and_credit_writes_shop_admin_only():
    async def _test():
        async with temp_user_token("super_admin") as super_tok:
            headers = {"Authorization": f"Bearer {super_tok}"}
            async with _client() as client:
                assert (await client.post("/api/v1/products", json={"name": "X"}, headers=headers)).status_code == 403
                assert (await client.post("/api/v1/services", json={"name": "X"}, headers=headers)).status_code == 403
                assert (
                    await client.post("/api/v1/inventory-products", json={"product": "p1"}, headers=headers)
                ).status_code == 403
                assert (
                    await client.post("/api/v1/credits", json={"department": "d1", "amount": 100}, headers=headers)
                ).status_code == 403

    run_async(_test())


def test_branch_admin_vs_manager_order_type_isolation():
    async def _test():
        b_id = str(uuid.uuid4())
        tag = uuid.uuid4().hex[:6].upper()
        async with AsyncSessionLocal() as db:
            db.add(Branch(id=b_id, name=f"Branch {tag}", code=f"BR-{tag}", active=True, deleted=False))
            await db.commit()

        try:
            async with temp_user_token("branch_admin", branch=b_id) as ba_tok:
                async with _client() as client:
                    assert (
                        await client.get("/api/v1/event-orders", headers={"Authorization": f"Bearer {ba_tok}"})
                    ).status_code == 200
                    assert (
                        await client.get("/api/v1/xerox-orders", headers={"Authorization": f"Bearer {ba_tok}"})
                    ).status_code == 403

            async with temp_user_token("manager", branch=b_id) as mgr_tok:
                async with _client() as client:
                    assert (
                        await client.get("/api/v1/xerox-orders", headers={"Authorization": f"Bearer {mgr_tok}"})
                    ).status_code == 200
                    assert (
                        await client.get("/api/v1/event-orders", headers={"Authorization": f"Bearer {mgr_tok}"})
                    ).status_code == 403
        finally:
            async with AsyncSessionLocal() as db:
                await db.execute(delete(Branch).where(Branch.id == b_id))
                await db.commit()

    run_async(_test())


def test_shop_admin_sees_own_shop_and_unassigned_approved_orders_only():
    async def _test():
        tag = uuid.uuid4().hex[:6].upper()
        b_id = str(uuid.uuid4())
        d_id = str(uuid.uuid4())
        shop_a = str(uuid.uuid4())
        shop_b = str(uuid.uuid4())
        o_pending = str(uuid.uuid4())
        o_rejected = str(uuid.uuid4())
        o_unassigned_approved = str(uuid.uuid4())
        o_shop_a_inprog = str(uuid.uuid4())
        o_shop_b_inprog = str(uuid.uuid4())
        o_branch_approved_pending = str(uuid.uuid4())
        o_draft = str(uuid.uuid4())

        admin_id = await get_active_user_id()
        async with AsyncSessionLocal() as db:
            db.add(Branch(id=b_id, name=f"B {tag}", code=f"B-{tag}", active=True, deleted=False))
            db.add(Department(id=d_id, name=f"D {tag}", code=f"D-{tag}", branch=b_id, active=True, deleted=False))
            db.add(Shop(id=shop_a, name=f"ShopA {tag}", code=f"SA-{tag}", phone="9999999991", createdBy=admin_id, active=True, deleted=False))
            db.add(Shop(id=shop_b, name=f"ShopB {tag}", code=f"SB-{tag}", phone="9999999992", createdBy=admin_id, active=True, deleted=False))
            await db.flush()

            db.add_all(
                [
                    Order(
                        _id=o_pending,
                        code=f"ORD-P-{tag}",
                        orderType="WORK_ORDER",
                        branch=b_id,
                        department=d_id,
                        shop=None,
                        createdBy=admin_id,
                        status="pending",
                        items=[],
                        deleted=False,
                    ),
                    Order(
                        _id=o_rejected,
                        code=f"ORD-R-{tag}",
                        orderType="WORK_ORDER",
                        branch=b_id,
                        department=d_id,
                        shop=None,
                        createdBy=admin_id,
                        status="rejected",
                        items=[],
                        deleted=False,
                    ),
                    Order(
                        _id=o_unassigned_approved,
                        code=f"ORD-UA-{tag}",
                        orderType="WORK_ORDER",
                        branch=b_id,
                        department=d_id,
                        shop=None,
                        createdBy=admin_id,
                        status="approved",
                        items=[],
                        deleted=False,
                    ),
                    Order(
                        _id=o_shop_a_inprog,
                        code=f"ORD-SA-{tag}",
                        orderType="WORK_ORDER",
                        branch=b_id,
                        department=d_id,
                        shop=shop_a,
                        createdBy=admin_id,
                        status="in_progress",
                        items=[],
                        deleted=False,
                    ),
                    Order(
                        _id=o_shop_b_inprog,
                        code=f"ORD-SB-{tag}",
                        orderType="WORK_ORDER",
                        branch=b_id,
                        department=d_id,
                        shop=shop_b,
                        createdBy=admin_id,
                        status="in_progress",
                        items=[],
                        deleted=False,
                    ),
                    Order(
                        _id=o_branch_approved_pending,
                        code=f"ORD-BAP-{tag}",
                        orderType="WORK_ORDER",
                        branch=b_id,
                        department=d_id,
                        shop=None,
                        createdBy=admin_id,
                        status="pending",
                        branchAdminApproval={"status": "approved"},
                        items=[],
                        deleted=False,
                    ),
                    Order(
                        _id=o_draft,
                        code=f"ORD-DR-{tag}",
                        orderType="WORK_ORDER",
                        branch=b_id,
                        department=d_id,
                        shop=None,
                        createdBy=admin_id,
                        status="draft",
                        items=[],
                        deleted=False,
                    ),
                ]
            )
            await db.commit()

        try:
            async with temp_user_token("shop_admin", shop=shop_a) as sa_tok:
                async with _client() as client:
                    r = await client.get(
                        f"/api/v1/orders?search={tag}&limit=50",
                        headers={"Authorization": f"Bearer {sa_tok}"},
                    )
                    assert r.status_code == 200
                    returned_ids = {item["id"] for item in r.json()["data"]}

                    assert o_unassigned_approved in returned_ids
                    assert o_branch_approved_pending in returned_ids
                    assert o_shop_a_inprog in returned_ids
                    assert o_pending not in returned_ids
                    assert o_draft not in returned_ids
                    assert o_rejected not in returned_ids
                    assert o_shop_b_inprog not in returned_ids

                    r_idor = await client.get(
                        f"/api/v1/orders/{o_shop_b_inprog}",
                        headers={"Authorization": f"Bearer {sa_tok}"},
                    )
                    assert r_idor.status_code == 403
        finally:
            async with AsyncSessionLocal() as db:
                await db.execute(
                    delete(Order).where(
                        Order._id.in_(
                            [
                                o_pending,
                                o_rejected,
                                o_unassigned_approved,
                                o_shop_a_inprog,
                                o_shop_b_inprog,
                                o_branch_approved_pending,
                                o_draft,
                            ]
                        )
                    )
                )
                await db.execute(delete(Shop).where(Shop.id.in_([shop_a, shop_b])))
                await db.execute(delete(Department).where(Department.id == d_id))
                await db.execute(delete(Branch).where(Branch.id == b_id))
                await db.commit()

    run_async(_test())


def test_order_mass_assignment_and_cross_branch_dept_idor():
    async def _test():
        tag = uuid.uuid4().hex[:6].upper()
        b1, b2 = str(uuid.uuid4()), str(uuid.uuid4())
        d1 = str(uuid.uuid4())
        created_order_id: str | None = None

        async with AsyncSessionLocal() as db:
            db.add_all(
                [
                    Branch(id=b1, name=f"B1 {tag}", code=f"B1-{tag}", active=True, deleted=False),
                    Branch(id=b2, name=f"B2 {tag}", code=f"B2-{tag}", active=True, deleted=False),
                ]
            )
            await db.flush()
            db.add(Department(id=d1, name=f"D1 {tag}", code=f"D1-{tag}", branch=b1, active=True, deleted=False))
            await db.commit()

        try:
            async with temp_user_token("branch_admin", branch=b2) as ba2_tok:
                async with _client() as client:
                    r_dept = await client.post(
                        "/api/v1/departments",
                        json={"name": f"Sneaky {tag}", "code": f"SNK-{tag}", "branch": b1},
                        headers={"Authorization": f"Bearer {ba2_tok}"},
                    )
                    assert r_dept.status_code == 403

            async with temp_user_token("department_admin", branch=b1, department=d1) as da_tok:
                async with _client() as client:
                    r_ord = await client.post(
                        "/api/v1/orders",
                        json={
                            "orderType": "XEROX_ORDER",
                            "branch": b2,
                            "department": d1,
                            "purpose": f"Mass assign test {tag}",
                            "status": "approved",
                            "branchAdminApproval": {"status": "approved"},
                            "superAdminApproval": {"status": "approved"},
                            "items": [{"type": "Service", "item": "svc-test-1", "name": "Notes", "quantity": 10, "price": 2}],
                        },
                        headers={"Authorization": f"Bearer {da_tok}"},
                    )
                    assert r_ord.status_code == 201
                    data = r_ord.json()["data"]
                    created_order_id = data["id"]
                    assert data["status"] == "draft"
                    order_branch = data["branch"]["id"] if isinstance(data["branch"], dict) else data["branch"]
                    assert order_branch == b1
        finally:
            async with AsyncSessionLocal() as db:
                if created_order_id:
                    await db.execute(delete(Order).where(Order._id == created_order_id))
                await db.execute(delete(Department).where(Department.id == d1))
                await db.execute(delete(Branch).where(Branch.id.in_([b1, b2])))
                await db.commit()

    run_async(_test())
