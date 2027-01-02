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


def test_user_full_crud_and_role_validation():
    async def _test():
        uid = await get_active_user_id()
        token = create_access_token(
            {"id": uid, "role": "super_admin", "active": True}
        )
        headers = {"Authorization": f"Bearer {token}"}
        unique_login = f"FTU-{uuid.uuid4().hex[:6].upper()}"
        user_id = None

        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:
            try:
                # Role validation: shop_admin without shop returns 400
                bad = await client.post(
                    "/api/v1/users",
                    json={
                        "name": "Bad Shop Admin",
                        "email": "badshop@test.edu",
                        "phone": "9999999999",
                        "role": "shop_admin",
                    },
                    headers=headers,
                )
                assert bad.status_code == 400

                # 1. Create staff user (uses default password 'srm@123')
                res = await client.post(
                    "/api/v1/users",
                    json={
                        "name": "FastAPI Test User",
                        "login_id": unique_login,
                        "email": "ftu@test.edu",
                        "phone": "9999999999",
                        "role": "staff",
                    },
                    headers=headers,
                )
                assert res.status_code == 201, res.text
                created = res.json()["data"]
                user_id = created["_id"]
                assert created["login_id"] == unique_login
                assert "password" not in created

                # 2. List with role + search filter
                res = await client.get(
                    "/api/v1/users",
                    params={"role": "staff", "search": unique_login},
                    headers=headers,
                )
                assert res.status_code == 200
                assert any(u["_id"] == user_id for u in res.json()["data"])

                # 3. Get by ID
                res = await client.get(f"/api/v1/users/{user_id}", headers=headers)
                assert res.status_code == 200

                # 4. Update
                res = await client.put(
                    f"/api/v1/users/{user_id}",
                    json={"name": "FastAPI Updated User"},
                    headers=headers,
                )
                assert res.status_code == 200
                assert res.json()["data"]["name"] == "FastAPI Updated User"

                # 5. Active status toggle
                res = await client.patch(
                    f"/api/v1/users/{user_id}/active-status",
                    json={"active": False},
                    headers=headers,
                )
                assert res.status_code == 200
                assert res.json()["data"]["active"] is False

                # 6. Soft delete
                res = await client.delete(f"/api/v1/users/{user_id}", headers=headers)
                assert res.status_code == 200
                assert res.json()["data"]["deleted"] is True

                # 7. Retrieve
                res = await client.put(
                    f"/api/v1/users/{user_id}/retrieve", headers=headers
                )
                assert res.status_code == 200
                assert res.json()["data"]["deleted"] is False
            finally:
                if user_id:
                    res = await client.delete(
                        f"/api/v1/users/{user_id}/erase", headers=headers
                    )
                    assert res.status_code == 200

    _run(_test())
