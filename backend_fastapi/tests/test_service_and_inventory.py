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


def test_service_and_inventory_product_lifecycle():
    async def _test():
        uid = await get_active_user_id()
        token = create_access_token(
            {"id": uid, "role": "super_admin", "active": True}
        )
        headers = {"Authorization": f"Bearer {token}"}
        prod_id = None
        svc_id = None
        ip_id = None

        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:
            try:
                # Create a product
                res = await client.post(
                    "/api/v1/products",
                    json={"name": f"FastAPI IP Prod {uuid.uuid4().hex[:5]}"},
                    headers=headers,
                )
                assert res.status_code == 201, res.text
                prod_id = res.json()["data"]["_id"]

                # Create inventory product
                res = await client.post(
                    "/api/v1/inventory-products",
                    json={"product": prod_id, "quantity": 50, "price": 10},
                    headers=headers,
                )
                assert res.status_code == 201, res.text
                ip_id = res.json()["data"]["_id"]
                assert res.json()["data"]["quantity"] == 50

                # Create service linked to product material
                res = await client.post(
                    "/api/v1/services",
                    json={
                        "name": f"FastAPI Test Svc {uuid.uuid4().hex[:5]}",
                        "unit": "per page",
                        "price": 5,
                        "materials": [{"product": prod_id, "quantity": 2}],
                    },
                    headers=headers,
                )
                assert res.status_code == 201, res.text
                svc_id = res.json()["data"]["_id"]
                assert len(res.json()["data"]["materials"]) == 1

                # List both
                assert (await client.get("/api/v1/services", headers=headers)).status_code == 200
                assert (await client.get("/api/v1/inventory-products", headers=headers)).status_code == 200
            finally:
                if svc_id:
                    await client.delete(f"/api/v1/services/{svc_id}/erase", headers=headers)
                if ip_id:
                    await client.delete(f"/api/v1/inventory-products/{ip_id}/erase", headers=headers)
                if prod_id:
                    await client.delete(f"/api/v1/products/{prod_id}/erase", headers=headers)

    _run(_test())
