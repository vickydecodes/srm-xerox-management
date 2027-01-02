import asyncio
import httpx
from sqlalchemy import delete, select

from app.config.database import AsyncSessionLocal, engine
from app.core.dependencies.auth import create_access_token
from app.main import app
from app.modules.credit.models import CreditPayment
from app.modules.department.models import Department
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


def test_credit_and_dashboard_endpoints():
    async def scenario():
        async with AsyncSessionLocal() as db:
            sa = (await db.execute(select(User).where(User.role == "super_admin").limit(1))).scalar_one()
            dept = (await db.execute(select(Department).where(Department.deleted == False).limit(1))).scalar_one()
            shop_id = (await db.execute(select(Shop.id).limit(1))).scalar_one_or_none()
            sa_token = create_access_token({"id": sa.id, "role": "super_admin", "active": True})
            dept_id = dept.id

        sa_headers = {"Authorization": f"Bearer {sa_token}"}
        cp_id = None

        transport = httpx.ASGITransport(app=app)
        async with (
            temp_user_token("department_admin", department=dept_id) as dept_token,
            temp_user_token("shop_admin", shop=shop_id) as shop_token,
            httpx.AsyncClient(transport=transport, base_url="http://testserver") as client,
        ):
            dept_headers = {"Authorization": f"Bearer {dept_token}"}
            shop_headers = {"Authorization": f"Bearer {shop_token}"}
            try:
                # 1. Credits CRUD (shop_admin only for writes; super_admin gets 403)
                forbid_cp = await client.post(
                    "/api/v1/credits",
                    headers=sa_headers,
                    json={
                        "department": dept_id,
                        "bills": ["bill-pytest-1"],
                        "amount": 150.0,
                        "paymentMethod": "CASH",
                        "remarks": "Should fail",
                    },
                )
                assert forbid_cp.status_code == 403

                create_res = await client.post(
                    "/api/v1/credits",
                    headers=shop_headers,
                    json={
                        "department": dept_id,
                        "bills": ["bill-pytest-1"],
                        "amount": 150.0,
                        "paymentMethod": "CASH",
                        "remarks": "Pytest credit payment",
                    },
                )
                assert create_res.status_code == 201, create_res.text
                cp_id = create_res.json()["data"]["_id"]

                list_res = await client.get("/api/v1/credits?limit=5", headers=sa_headers)
                assert list_res.status_code == 200, list_res.text

                get_res = await client.get(f"/api/v1/credits/{cp_id}", headers=sa_headers)
                assert get_res.status_code == 200, get_res.text

                upd_res = await client.put(
                    f"/api/v1/credits/{cp_id}",
                    headers=shop_headers,
                    json={"remarks": "Updated pytest credit"},
                )
                assert upd_res.status_code == 200, upd_res.text
                assert upd_res.json()["data"]["remarks"] == "Updated pytest credit"

                # 2. Dashboards
                dash_res = await client.get(
                    "/api/v1/dashboards/super-admin?variant=monthly", headers=sa_headers
                )
                assert dash_res.status_code == 200, dash_res.text
                data = dash_res.json()["data"]
                assert "stats" in data and "branches" in data["stats"]

                # RBAC: department_admin cannot access super-admin dashboard
                forbid_res = await client.get(
                    "/api/v1/dashboards/super-admin", headers=dept_headers
                )
                assert forbid_res.status_code == 403

                # department_admin can access their own dashboard
                dept_dash = await client.get(
                    "/api/v1/dashboards/department-admin?variant=monthly", headers=dept_headers
                )
                assert dept_dash.status_code == 200, dept_dash.text
                assert "stats" in dept_dash.json()["data"]
            finally:
                if cp_id:
                    async with AsyncSessionLocal() as db:
                        await db.execute(delete(CreditPayment).where(CreditPayment.id == cp_id))
                        await db.commit()

    _run(scenario())
