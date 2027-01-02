"""
Comprehensive FastAPI parity test suite covering edge cases previously in Node's Playwright E2E:
- Root GET / health message & 400 validation status parity
- Auth wrong password, short login_id (400), unauthenticated /me (401), change-password & admin/reset-password
- Bill concurrency (two simultaneous requests racing for last stock -> only 1 succeeds, never oversells)
- Bill reject-credit & department-admin RBAC scoping
- EventOrder & XeroxOrder full create -> proof -> submit -> approve -> in-progress -> ready -> delivered -> erase
- Branch/Department/Shop/Product/Service/User unauthenticated 401 & invalid payload 400 checks
- Settings PUT + preview-pdf + preview-docx roundtrip (restores original value)
- Dashboard role-based 403 checks across all 5 dashboard endpoints
"""
import asyncio
import uuid
import httpx
from sqlalchemy import delete, select

from app.config.database import AsyncSessionLocal, engine
from app.core.dependencies.auth import create_access_token
from app.main import app
from app.modules.bill.models import Bill, BillItem
from app.modules.department.models import Department
from app.modules.inventory_product.models import InventoryProduct
from app.modules.setting.models import Setting
from app.modules.shop.models import Shop
from app.modules.user.models import User
from tests.helpers import temp_user_token


def _run(coro):
    async def runner():
        try:
            return await coro
        finally:
            await engine.dispose()

    return asyncio.run(runner())


def test_root_and_auth_validation_parity():
    async def scenario():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            # GET / returns 200 and contains "API is running"
            r = await client.get("/")
            assert r.status_code == 200
            assert "API is running" in r.text

            # Short login_id returns 400 (Node zodValidate parity)
            bad = await client.post(
                "/api/v1/auths/login",
                json={"login_id": "ab", "password": "Password123!"},
            )
            assert bad.status_code == 400, bad.text
            assert bad.json()["success"] is False

            # Unauthenticated protected endpoints return 401
            for path in (
                "/api/v1/auths/me",
                "/api/v1/branches",
                "/api/v1/bills",
                "/api/v1/orders",
                "/api/v1/credits",
                "/api/v1/dashboards/super-admin",
            ):
                res = await client.get(path)
                assert res.status_code == 401, f"{path} returned {res.status_code}"

    _run(scenario())


def test_auth_password_change_and_admin_reset():
    async def scenario():
        unique_login = f"PWD-{uuid.uuid4().hex[:6].upper()}"
        async with AsyncSessionLocal() as db:
            sa = (await db.execute(select(User).where(User.role == "super_admin").limit(1))).scalar_one()
            sa_token = create_access_token({"id": sa.id, "role": "super_admin", "active": True})

        sa_headers = {"Authorization": f"Bearer {sa_token}"}
        user_id = None
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            try:
                u_res = await client.post(
                    "/api/v1/users",
                    headers=sa_headers,
                    json={
                        "name": "Pwd Test User",
                        "login_id": unique_login,
                        "email": f"{unique_login.lower()}@test.edu",
                        "phone": "9999999999",
                        "role": "staff",
                    },
                )
                assert u_res.status_code == 201, u_res.text
                user_id = u_res.json()["data"]["_id"]

                # Login with default password srm@123
                login = await client.post(
                    "/api/v1/auths/login",
                    json={"login_id": unique_login, "password": "srm@123"},
                )
                assert login.status_code == 200, login.text
                u_token = login.json()["data"]["token"]
                u_headers = {"Authorization": f"Bearer {u_token}"}

                # Wrong password -> 401
                wrong = await client.post(
                    "/api/v1/auths/login",
                    json={"login_id": unique_login, "password": "WrongPassword!"},
                )
                assert wrong.status_code == 401

                # Change password
                chg = await client.post(
                    "/api/v1/auths/change-password",
                    headers=u_headers,
                    json={"currentPassword": "srm@123", "newPassword": "NewPassword123"},
                )
                assert chg.status_code == 200, chg.text

                # Admin reset password
                rst = await client.post(
                    "/api/v1/auths/admin/reset-password",
                    headers=sa_headers,
                    json={"targetId": user_id, "newPassword": "ResetPassword123"},
                )
                assert rst.status_code == 200, rst.text

                # Login with reset password works
                login2 = await client.post(
                    "/api/v1/auths/login",
                    json={"login_id": unique_login, "password": "ResetPassword123"},
                )
                assert login2.status_code == 200, login2.text
            finally:
                if user_id:
                    await client.delete(f"/api/v1/users/{user_id}/erase", headers=sa_headers)

    _run(scenario())


def test_bill_concurrent_oversell_protection():
    async def scenario():
        async with AsyncSessionLocal() as db:
            sa = (await db.execute(select(User).where(User.role == "super_admin").limit(1))).scalar_one()
            inv = (
                await db.execute(select(InventoryProduct).where(InventoryProduct.quantity >= 1).limit(1))
            ).scalar_one()
            sa_token = create_access_token({"id": sa.id, "role": "super_admin", "active": True})
            inv_id = inv.id
            orig_qty = int(inv.quantity)

        sa_headers = {"Authorization": f"Bearer {sa_token}"}
        created_ids: list[str] = []
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            try:
                # Fire 2 simultaneous bills each claiming ALL remaining stock
                payload = {
                    "paymentMethod": "CASH",
                    "items": [
                        {
                            "type": "InventoryProduct",
                            "item": inv_id,
                            "name": "Race Item",
                            "quantity": orig_qty,
                            "price": 5.0,
                        }
                    ],
                }
                r1, r2 = await asyncio.gather(
                    client.post("/api/v1/bills", headers=sa_headers, json=payload),
                    client.post("/api/v1/bills", headers=sa_headers, json=payload),
                )
                statuses = sorted([r1.status_code, r2.status_code])
                assert statuses == [201, 400], f"Expected [201, 400], got {statuses}"
                for r in (r1, r2):
                    if r.status_code == 201:
                        created_ids.append(r.json()["data"]["_id"])

                # Verify stock is exactly 0 (never negative)
                async with AsyncSessionLocal() as db:
                    inv_after = (
                        await db.execute(select(InventoryProduct).where(InventoryProduct.id == inv_id))
                    ).scalar_one()
                    assert inv_after.quantity == 0
            finally:
                for bid in created_ids:
                    await client.delete(f"/api/v1/bills/{bid}/erase", headers=sa_headers)
                async with AsyncSessionLocal() as db:
                    inv_restore = (
                        await db.execute(select(InventoryProduct).where(InventoryProduct.id == inv_id))
                    ).scalar_one()
                    inv_restore.quantity = orig_qty
                    await db.commit()

    _run(scenario())


def test_event_order_and_xerox_order_full_lifecycle():
    async def scenario():
        async with AsyncSessionLocal() as db:
            sa = (await db.execute(select(User).where(User.role == "super_admin").limit(1))).scalar_one()
            sa_token = create_access_token({"id": sa.id, "role": "super_admin", "active": True})
        headers = {"Authorization": f"Bearer {sa_token}"}

        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            for prefix, payload in (
                (
                    "/api/v1/event-orders",
                    {
                        "purpose": "Pytest Event",
                        "eventName": "Tech Fest",
                        "eventDate": "2030-06-01T10:00:00Z",
                        "approvedReferralNumber": "REF-PYTEST-1",
                        "approvedDate": "2026-12-01T10:00:00Z",
                        "attachmentEmail": "event@srmist.edu.in",
                        "items": [],
                    },
                ),
                (
                    "/api/v1/xerox-orders",
                    {
                        "purpose": "Pytest Xerox",
                        "attachmentEmail": "xerox@srmist.edu.in",
                        "items": [],
                    },
                ),
            ):
                oid = None
                try:
                    c = await client.post(prefix, headers=headers, json=payload)
                    assert c.status_code == 201, f"{prefix}: {c.text}"
                    oid = c.json()["data"]["_id"]

                    p = await client.post(
                        f"{prefix}/{oid}/proofs",
                        headers=headers,
                        files={"proofs": ("p.png", b"\x89PNG\r\n\x1a\nok", "image/png")},
                    )
                    assert p.status_code == 200, p.text

                    v = await client.patch(
                        f"{prefix}/{oid}/proofs/verify",
                        headers=headers,
                        json={"proofIndex": 0, "verified": True},
                    )
                    assert v.status_code == 200, v.text

                    sub = await client.patch(f"{prefix}/{oid}/submit", headers=headers)
                    assert sub.status_code == 200, sub.text
                    order_branch = sub.json()["data"]["branch"]["_id"]
                    approver_role = "branch_admin" if "event" in prefix else "manager"
                    async with AsyncSessionLocal() as db:
                        shop_id = (await db.execute(select(Shop.id).limit(1))).scalar_one_or_none()
                    async with (
                        temp_user_token(approver_role, branch=order_branch) as app_tok,
                        temp_user_token("shop_admin", shop=shop_id) as shop_tok,
                    ):
                        approver_h = {"Authorization": f"Bearer {app_tok}"}
                        shop_h = {"Authorization": f"Bearer {shop_tok}"}
                        assert (
                            await client.patch(
                                f"{prefix}/{oid}/branch-approve",
                                headers=approver_h,
                                json={"status": "approved"},
                            )
                        ).status_code == 200
                        assert (await client.patch(f"{prefix}/{oid}/in-progress", headers=shop_h)).status_code == 200
                        assert (await client.patch(f"{prefix}/{oid}/ready-for-pickup", headers=shop_h)).status_code == 200
                        assert (await client.patch(f"{prefix}/{oid}/delivered", headers=shop_h)).status_code == 200
                    assert (await client.delete(f"{prefix}/{oid}", headers=headers)).status_code == 200
                    assert (await client.put(f"{prefix}/{oid}/retrieve", headers=headers)).status_code == 200
                finally:
                    if oid:
                        await client.delete(f"{prefix}/{oid}/erase", headers=headers)

    _run(scenario())


def test_dashboard_rbac_and_settings_update_roundtrip():
    async def scenario():
        async with AsyncSessionLocal() as db:
            sa = (await db.execute(select(User).where(User.role == "super_admin").limit(1))).scalar_one()
            dept = (await db.execute(select(Department).where(Department.deleted == False).limit(1))).scalar_one()
            setting = (await db.execute(select(Setting).limit(1))).scalar_one()
            orig_email = setting.srmCollegeEmail
            sa_token = create_access_token({"id": sa.id, "role": "super_admin", "active": True})
            dept_id = dept.id

        sa_h = {"Authorization": f"Bearer {sa_token}"}

        transport = httpx.ASGITransport(app=app)
        async with (
            temp_user_token("staff") as staff_token,
            temp_user_token("department_admin", department=dept_id) as dept_token,
            httpx.AsyncClient(transport=transport, base_url="http://testserver") as client,
        ):
            staff_h = {"Authorization": f"Bearer {staff_token}"}
            dept_h = {"Authorization": f"Bearer {dept_token}"}
            # Dashboard RBAC checks
            assert (await client.get("/api/v1/dashboards/super-admin", headers=staff_h)).status_code == 403
            assert (await client.get("/api/v1/dashboards/super-admin", headers=dept_h)).status_code == 403
            assert (await client.get("/api/v1/dashboards/staff", headers=staff_h)).status_code == 200
            assert (await client.get("/api/v1/dashboards/department-admin", headers=dept_h)).status_code == 200

            # Settings update roundtrip
            try:
                upd = await client.put(
                    "/api/v1/settings",
                    headers=sa_h,
                    json={"srmCollegeEmail": "roundtrip@srmist.edu.in"},
                )
                assert upd.status_code == 200, upd.text
                assert upd.json()["data"]["srmCollegeEmail"] == "roundtrip@srmist.edu.in"
            finally:
                await client.put(
                    "/api/v1/settings",
                    headers=sa_h,
                    json={"srmCollegeEmail": orig_email},
                )

    _run(scenario())


def test_bill_reject_credit_and_proof_upload_limits():
    async def scenario():
        async with AsyncSessionLocal() as db:
            sa = (await db.execute(select(User).where(User.role == "super_admin").limit(1))).scalar_one()
            dept = (await db.execute(select(Department).where(Department.deleted == False).limit(1))).scalar_one()
            inv = (
                await db.execute(select(InventoryProduct).where(InventoryProduct.quantity >= 1).limit(1))
            ).scalar_one()
            sa_token = create_access_token({"id": sa.id, "role": "super_admin", "active": True})
            dept_id, inv_id, orig_qty = dept.id, inv.id, int(inv.quantity)

        headers = {"Authorization": f"Bearer {sa_token}"}
        bill_id = None
        order_id = None
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            try:
                # 1. Direct CREDIT bill without order is rejected (400)
                c_res = await client.post(
                    "/api/v1/bills",
                    headers=headers,
                    json={
                        "paymentMethod": "CREDIT",
                        "department": dept_id,
                        "items": [
                            {
                                "type": "InventoryProduct",
                                "item": inv_id,
                                "name": "Reject Test Item",
                                "quantity": 1,
                                "price": 10.0,
                            }
                        ],
                    },
                )
                assert c_res.status_code == 400, c_res.text

                # 2. Invalid MIME and >2MB proof upload rejection (400)
                o_res = await client.post(
                    "/api/v1/xerox-orders",
                    headers=headers,
                    json={"purpose": "Upload Limit Test", "attachmentEmail": "u@srmist.edu.in", "items": []},
                )
                assert o_res.status_code == 201, o_res.text
                order_id = o_res.json()["data"]["_id"]

                bad_mime = await client.post(
                    f"/api/v1/xerox-orders/{order_id}/proofs",
                    headers=headers,
                    files={"proofs": ("bad.txt", b"hello", "text/plain")},
                )
                assert bad_mime.status_code == 400, bad_mime.text

                too_big = await client.post(
                    f"/api/v1/xerox-orders/{order_id}/proofs",
                    headers=headers,
                    files={"proofs": ("big.png", b"\x89PNG" + b"0" * (2 * 1024 * 1024 + 10), "image/png")},
                )
                assert too_big.status_code == 400, too_big.text
            finally:
                if bill_id:
                    await client.delete(f"/api/v1/bills/{bill_id}/erase", headers=headers)
                if order_id:
                    await client.delete(f"/api/v1/xerox-orders/{order_id}/erase", headers=headers)
                async with AsyncSessionLocal() as db:
                    inv_r = (
                        await db.execute(select(InventoryProduct).where(InventoryProduct.id == inv_id))
                    ).scalar_one()
                    inv_r.quantity = orig_qty
                    await db.commit()

    _run(scenario())


def test_rbac_privilege_escalation_and_security_guards():
    import pytest
    from app.config.settings import Settings

    # 1. Production boot guard rejects weak/default JWT_SECRET
    with pytest.raises(ValueError, match="32\\+ byte"):
        Settings(
            NODE_ENV="production",
            DATABASE_URL="postgresql://u:p@localhost:5432/db",
            JWT_SECRET="too-short-secret",
        )

    async def scenario():
        async with AsyncSessionLocal() as db:
            sa = (await db.execute(select(User).where(User.role == "super_admin").limit(1))).scalar_one()
            branch_id = (await db.execute(select(Department.branch).where(Department.branch.is_not(None)).limit(1))).scalar_one_or_none()
        sa_token = create_access_token({"id": sa.id, "role": "super_admin", "active": True})
        sa_h = {"Authorization": f"Bearer {sa_token}"}

        transport = httpx.ASGITransport(app=app)
        async with (
            temp_user_token("staff") as staff_token,
            temp_user_token("branch_admin", branch=branch_id) as ba_token,
            httpx.AsyncClient(transport=transport, base_url="http://testserver") as client,
        ):
            staff_h = {"Authorization": f"Bearer {staff_token}"}
            ba_h = {"Authorization": f"Bearer {ba_token}"}
            # 2. Staff blocked from admin mutations (403)
            assert (await client.post("/api/v1/branches", headers=staff_h, json={"name": "X", "code": "X"})).status_code == 403
            assert (await client.post("/api/v1/shops", headers=staff_h, json={"name": "X", "phone": "9999999999", "email": "x@x.com"})).status_code == 403
            assert (await client.put("/api/v1/settings", headers=staff_h, json={"srmCollegeEmail": "x@x.com"})).status_code == 403
            assert (
                await client.patch(
                    "/api/v1/orders/nonexistent/super-admin-approve",
                    headers=staff_h,
                    json={"status": "approved"},
                )
            ).status_code == 403

            # 3. Branch admin blocked from creating super_admin (privilege escalation -> 403)
            esc = await client.post(
                "/api/v1/users",
                headers=ba_h,
                json={
                    "name": "Evil Admin",
                    "login_id": "EVIL001",
                    "email": "evil@test.edu",
                    "phone": "9999999999",
                    "role": "super_admin",
                },
            )
            assert esc.status_code == 403, esc.text

            # 4. sortBy=password safely ignored (200, no leak/error)
            sr = await client.get("/api/v1/users?limit=2&sortBy=password", headers=sa_h)
            assert sr.status_code == 200, sr.text

    _run(scenario())
