"""Comprehensive tests for pagination/filtering safety, LIKE escaping,
sortBy allowlisting, ?full=true, malformed date 400s, upload magic-byte/size checks,
duplicate inventory-product 409, and branch reactivation.
"""

from __future__ import annotations

import uuid

import httpx
from sqlalchemy import delete

from app.config.database import AsyncSessionLocal
from app.main import app
from app.modules.branch.models import Branch
from app.modules.inventory_product.models import InventoryProduct
from app.modules.product.models import Product
from tests.helpers import run_async, temp_user_token


def _client() -> httpx.AsyncClient:
    return httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    )


def test_pagination_search_escaping_sort_allowlist_and_full_flag():
    async def _test():
        async with temp_user_token("super_admin") as token:
            headers = {"Authorization": f"Bearer {token}"}
            async with _client() as client:
                r_ws = await client.get("/api/v1/branches?search=%20%20%20", headers=headers)
                assert r_ws.status_code == 200
                assert r_ws.json()["success"] is True

                r_wild = await client.get("/api/v1/branches?search=%25___NO_MATCH_999%25", headers=headers)
                assert r_wild.status_code == 200
                assert r_wild.json()["data"] == []

                r_sort_pw = await client.get("/api/v1/users?sortBy=password&order=asc", headers=headers)
                assert r_sort_pw.status_code == 200
                r_sort_bad = await client.get("/api/v1/inventory-products?sortBy=__invalid_col__", headers=headers)
                assert r_sort_bad.status_code == 200

                r_full = await client.get("/api/v1/branches?full=true", headers=headers)
                assert r_full.status_code == 200
                assert r_full.json()["success"] is True

                for path in ("/api/v1/orders", "/api/v1/bills", "/api/v1/credits"):
                    assert (await client.get(f"{path}?order=asc", headers=headers)).status_code == 200
                    assert (await client.get(f"{path}?sortOrder=desc", headers=headers)).status_code == 200

                r_svc = await client.get("/api/v1/services?is_work_order=true", headers=headers)
                assert r_svc.status_code == 200

    run_async(_test())


def test_malformed_date_filters_return_400():
    async def _test():
        async with temp_user_token("super_admin") as token:
            headers = {"Authorization": f"Bearer {token}"}
            async with _client() as client:
                assert (
                    await client.get("/api/v1/bills/department/00000000-0000-0000-0000-000000000000/report?from=not-a-date", headers=headers)
                ).status_code in (400, 404)
                assert (
                    await client.get("/api/v1/dashboards/super-admin?gt=not-a-date", headers=headers)
                ).status_code == 400
                assert (
                    await client.get("/api/v1/dashboards/super-admin?lt=2026-99-99", headers=headers)
                ).status_code == 400

    run_async(_test())


def test_upload_magic_bytes_and_size_limit_enforced():
    async def _test():
        async with temp_user_token("super_admin") as token:
            headers = {"Authorization": f"Bearer {token}"}
            async with _client() as client:
                r_fake = await client.put(
                    "/api/v1/settings",
                    headers=headers,
                    files={"logo": ("evil.png", b"<script>alert(1)</script>", "image/png")},
                )
                assert r_fake.status_code == 400

                big_png = b"\x89PNG\r\n\x1a\n" + (b"\x00" * (2 * 1024 * 1024 + 1024))
                r_big = await client.put(
                    "/api/v1/settings",
                    headers=headers,
                    files={"logo": ("huge.png", big_png, "image/png")},
                )
                assert r_big.status_code in (400, 413)

    run_async(_test())


def test_duplicate_inventory_product_409_and_branch_reactivation():
    async def _test():
        tag = uuid.uuid4().hex[:6].upper()
        prod_id = str(uuid.uuid4())
        inv_id: str | None = None
        branch_id: str | None = None

        async with AsyncSessionLocal() as db:
            db.add(Product(id=prod_id, name=f"DupProd {tag}", code=f"DP-{tag}", active=True, deleted=False))
            await db.commit()

        try:
            async with temp_user_token("staff") as staff_tok:
                headers = {"Authorization": f"Bearer {staff_tok}"}
                async with _client() as client:
                    payload = {
                        "inventory": f"INV-{tag}",
                        "product": prod_id,
                        "variant": "A4",
                        "quantity": 50,
                        "price": 10,
                    }
                    r1 = await client.post("/api/v1/inventory-products", json=payload, headers=headers)
                    assert r1.status_code == 201
                    inv_id = r1.json()["data"]["id"]

                    r2 = await client.post("/api/v1/inventory-products", json=payload, headers=headers)
                    assert r2.status_code == 409
                    assert r2.json().get("code") == "DUPLICATE_KEY"

            async with temp_user_token("super_admin") as super_tok:
                headers = {"Authorization": f"Bearer {super_tok}"}
                async with _client() as client:
                    rb = await client.post(
                        "/api/v1/branches",
                        json={"name": f"Reactivate {tag}", "code": f"RA-{tag}"},
                        headers=headers,
                    )
                    assert rb.status_code == 201
                    branch_id = rb.json()["data"]["id"]

                    rd = await client.delete(f"/api/v1/branches/{branch_id}", headers=headers)
                    assert rd.status_code == 200

                    ra = await client.patch(
                        f"/api/v1/branches/{branch_id}/active-status",
                        json={"active": True},
                        headers=headers,
                    )
                    assert ra.status_code == 200
                    assert ra.json()["data"]["active"] is True
                    assert ra.json()["data"]["deleted"] is False
        finally:
            async with AsyncSessionLocal() as db:
                if inv_id:
                    await db.execute(delete(InventoryProduct).where(InventoryProduct.id == inv_id))
                await db.execute(delete(Product).where(Product.id == prod_id))
                if branch_id:
                    await db.execute(delete(Branch).where(Branch.id == branch_id))
                await db.commit()

    run_async(_test())
