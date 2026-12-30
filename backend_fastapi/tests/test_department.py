import asyncio
import uuid
import httpx

from app.config.database import engine
from app.core.dependencies.auth import create_access_token
from app.main import app
from tests.helpers import get_active_user_id


def _run(coro):
    async def _wrapper():
        try:
            return await coro
        finally:
            await engine.dispose()

    return asyncio.run(_wrapper())


def test_department_full_crud_lifecycle():
    async def _test():
        uid = await get_active_user_id()
        token = create_access_token(
            {"id": uid, "role": "super_admin", "active": True}
        )
        headers = {"Authorization": f"Bearer {token}"}
        unique_name = f"FastAPI Test Dept {uuid.uuid4().hex[:6]}"
        dept_id = None

        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:
            try:
                # 1. Create
                res = await client.post(
                    "/api/v1/departments",
                    json={"name": unique_name, "code": "FTD"},
                    headers=headers,
                )
                assert res.status_code == 201, res.text
                created = res.json()["data"]
                dept_id = created["_id"]
                assert created["name"] == unique_name

                # 2. List with search
                res = await client.get(
                    "/api/v1/departments",
                    params={"search": unique_name, "page": 1, "limit": 10},
                    headers=headers,
                )
                assert res.status_code == 200
                assert any(d["_id"] == dept_id for d in res.json()["data"])

                # 3. Get by ID
                res = await client.get(f"/api/v1/departments/{dept_id}", headers=headers)
                assert res.status_code == 200

                # 4. Update
                res = await client.put(
                    f"/api/v1/departments/{dept_id}",
                    json={"code": "FTD2"},
                    headers=headers,
                )
                assert res.status_code == 200
                assert res.json()["data"]["code"] == "FTD2"

                # 5. Active status toggle
                res = await client.patch(
                    f"/api/v1/departments/{dept_id}/active-status",
                    json={"active": False},
                    headers=headers,
                )
                assert res.status_code == 200
                assert res.json()["data"]["active"] is False

                # 6. Soft delete
                res = await client.delete(f"/api/v1/departments/{dept_id}", headers=headers)
                assert res.status_code == 200
                assert res.json()["data"]["deleted"] is True

                # 7. Retrieve
                res = await client.put(
                    f"/api/v1/departments/{dept_id}/retrieve", headers=headers
                )
                assert res.status_code == 200
                assert res.json()["data"]["deleted"] is False

                # 8. clear-credit rejects non-shop_admin with 403
                res = await client.post(
                    f"/api/v1/departments/{dept_id}/clear-credit",
                    json={"amount": 100, "paymentMethod": "CASH"},
                    headers=headers,
                )
                assert res.status_code == 403
            finally:
                if dept_id:
                    res = await client.delete(
                        f"/api/v1/departments/{dept_id}/erase", headers=headers
                    )
                    assert res.status_code == 200

    _run(_test())
