import asyncio
import uuid
import httpx

from app.config.database import engine
from app.core.dependencies.auth import create_access_token
from app.main import app
from tests.helpers import get_active_user_id, temp_user_token


def _run(coro):
    async def _wrapper():
        try:
            return await coro
        finally:
            await engine.dispose()

    return asyncio.run(_wrapper())


def test_product_full_crud_lifecycle():
    async def _test():
        uid = await get_active_user_id()
        sa_headers = {
            "Authorization": f"Bearer {create_access_token({'id': uid, 'role': 'super_admin', 'active': True})}"
        }
        unique_name = f"FastAPI Test Product {uuid.uuid4().hex[:6]}"
        prod_id = None

        async with (
            temp_user_token("staff") as staff_token,
            httpx.AsyncClient(
                transport=httpx.ASGITransport(app=app), base_url="http://test"
            ) as client,
        ):
            headers = {"Authorization": f"Bearer {staff_token}"}
            try:
                # Super admin cannot create products (staff only)
                forbid = await client.post(
                    "/api/v1/products",
                    json={"name": unique_name, "description": "Test desc"},
                    headers=sa_headers,
                )
                assert forbid.status_code == 403

                res = await client.post(
                    "/api/v1/products",
                    json={"name": unique_name, "description": "Test desc"},
                    headers=headers,
                )
                assert res.status_code == 201, res.text
                prod_id = res.json()["data"]["_id"]

                res = await client.get(
                    "/api/v1/products",
                    params={"search": unique_name},
                    headers=headers,
                )
                assert res.status_code == 200
                assert any(p["_id"] == prod_id for p in res.json()["data"])

                res = await client.get(f"/api/v1/products/{prod_id}", headers=headers)
                assert res.status_code == 200

                res = await client.put(
                    f"/api/v1/products/{prod_id}",
                    json={"description": "Updated desc"},
                    headers=headers,
                )
                assert res.status_code == 200
                assert res.json()["data"]["description"] == "Updated desc"

                res = await client.patch(
                    f"/api/v1/products/{prod_id}/active-status",
                    json={"active": False},
                    headers=headers,
                )
                assert res.status_code == 200
                assert res.json()["data"]["active"] is False

                res = await client.delete(f"/api/v1/products/{prod_id}", headers=headers)
                assert res.status_code == 200
                assert res.json()["data"]["deleted"] is True

                res = await client.put(
                    f"/api/v1/products/{prod_id}/retrieve", headers=headers
                )
                assert res.status_code == 200
                assert res.json()["data"]["deleted"] is False
            finally:
                if prod_id:
                    res = await client.delete(
                        f"/api/v1/products/{prod_id}/erase", headers=headers
                    )
                    assert res.status_code == 200

    _run(_test())
