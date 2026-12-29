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


def test_settings_get_and_search_service_stock():
    async def _test():
        uid = await get_active_user_id()
        token = create_access_token(
            {"id": uid, "role": "super_admin", "active": True}
        )
        headers = {"Authorization": f"Bearer {token}"}
        unique_tag = uuid.uuid4().hex[:6]
        prod_id = None
        ip_id = None
        svc_id = None

        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:
            try:
                # Settings GET
                sres = await client.get("/api/v1/settings", headers=headers)
                assert sres.status_code == 200
                assert "srmCollegeEmail" in sres.json()["data"]

                # Create product (stock=10) + service using 2 per unit -> expected service qty = 5
                prod = await client.post(
                    "/api/v1/products",
                    json={"name": f"SearchProd-{unique_tag}"},
                    headers=headers,
                )
                assert prod.status_code == 201
                prod_id = prod.json()["data"]["_id"]

                ip = await client.post(
                    "/api/v1/inventory-products",
                    json={"product": prod_id, "quantity": 10, "price": 3},
                    headers=headers,
                )
                assert ip.status_code == 201
                ip_id = ip.json()["data"]["_id"]

                svc = await client.post(
                    "/api/v1/services",
                    json={
                        "name": f"SearchSvc-{unique_tag}",
                        "unit": "per unit",
                        "price": 12,
                        "materials": [{"product": prod_id, "quantity": 2}],
                    },
                    headers=headers,
                )
                assert svc.status_code == 201
                svc_id = svc.json()["data"]["_id"]

                # Search returns service with computed stock = floor(10 / 2) = 5
                srch = await client.get(
                    "/api/v1/searches/products",
                    params={"q": f"SearchSvc-{unique_tag}"},
                    headers=headers,
                )
                assert srch.status_code == 200
                matches = [x for x in srch.json()["data"] if x["_id"] == svc_id]
                assert len(matches) == 1
                assert matches[0]["quantity"] == 5
            finally:
                if svc_id:
                    await client.delete(f"/api/v1/services/{svc_id}/erase", headers=headers)
                if ip_id:
                    await client.delete(f"/api/v1/inventory-products/{ip_id}/erase", headers=headers)
                if prod_id:
                    await client.delete(f"/api/v1/products/{prod_id}/erase", headers=headers)

    _run(_test())
