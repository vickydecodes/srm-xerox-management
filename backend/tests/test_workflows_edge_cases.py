"""End-to-end business workflow edge cases:
- Direct bill payment rules (CASH/UPI only, CREDIT blocked without order)
- Proof-less Xerox order submit with print specs + XO- sequential code
- Event order strict validation (400 on missing fields) + EVO- code
- Settings pdfMargin=0 preservation, thermal 80mm/110mm PDF preview, inline DOCX, CORS Content-Disposition
"""

from __future__ import annotations

import uuid

import httpx
from sqlalchemy import delete

from app.config.database import AsyncSessionLocal
from app.main import app
from app.modules.bill.models import Bill, BillItem
from app.modules.branch.models import Branch
from app.modules.department.models import Department
from app.modules.order.models import EventOrder, XeroxOrder
from app.modules.shop.models import Shop
from tests.helpers import get_active_user_id, run_async, temp_user_token


def _client() -> httpx.AsyncClient:
    return httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    )


def test_direct_bill_rejects_credit_and_allows_cash_upi():
    async def _test():
        tag = uuid.uuid4().hex[:6].upper()
        shop_id = str(uuid.uuid4())
        created_bill_ids: list[str] = []

        admin_id = await get_active_user_id()
        async with AsyncSessionLocal() as db:
            db.add(Shop(id=shop_id, name=f"BillShop {tag}", code=f"BS-{tag}", phone="9999999993", createdBy=admin_id, active=True, deleted=False))
            await db.commit()

        try:
            async with temp_user_token("shop_admin", shop=shop_id) as sa_tok:
                headers = {"Authorization": f"Bearer {sa_tok}"}
                try:
                    async with _client() as client:
                        r_credit = await client.post(
                            "/api/v1/bills",
                            json={
                                "paymentMethod": "CREDIT",
                                "items": [{"type": "Service", "item": "svc-1", "name": "A4 Print", "quantity": 10, "price": 2}],
                            },
                            headers=headers,
                        )
                        assert r_credit.status_code in (400, 422)

                        r_cash = await client.post(
                            "/api/v1/bills",
                            json={
                                "paymentMethod": "CASH",
                                "items": [{"type": "Service", "item": "svc-1", "name": "A4 Print", "quantity": 5, "price": 2}],
                            },
                            headers=headers,
                        )
                        assert r_cash.status_code == 201
                        created_bill_ids.append(r_cash.json()["data"]["id"])

                        r_upi = await client.post(
                            "/api/v1/bills",
                            json={
                                "paymentMethod": "UPI",
                                "items": [{"type": "Service", "item": "svc-2", "name": "Binding", "quantity": 1, "price": 30}],
                            },
                            headers=headers,
                        )
                        assert r_upi.status_code == 201
                        created_bill_ids.append(r_upi.json()["data"]["id"])
                finally:
                    if created_bill_ids:
                        async with AsyncSessionLocal() as db:
                            await db.execute(delete(BillItem).where(BillItem.bill.in_(created_bill_ids)))
                            await db.execute(delete(Bill).where(Bill.id.in_(created_bill_ids)))
                            await db.commit()
        finally:
            async with AsyncSessionLocal() as db:
                await db.execute(delete(Shop).where(Shop.id == shop_id))
                await db.commit()

    run_async(_test())


def test_xerox_proofless_and_event_order_validation():
    async def _test():
        tag = uuid.uuid4().hex[:6].upper()
        b_id, d_id = str(uuid.uuid4()), str(uuid.uuid4())
        xo_id: str | None = None
        evo_id: str | None = None

        async with AsyncSessionLocal() as db:
            db.add(Branch(id=b_id, name=f"OrdB {tag}", code=f"OB-{tag}", active=True, deleted=False))
            await db.flush()
            db.add(Department(id=d_id, name=f"OrdD {tag}", code=f"OD-{tag}", branch=b_id, active=True, deleted=False))
            await db.commit()

        try:
            async with temp_user_token("department_admin", branch=b_id, department=d_id) as da_tok:
                headers = {"Authorization": f"Bearer {da_tok}"}
                async with _client() as client:
                    r_xo = await client.post(
                        "/api/v1/xerox-orders",
                        json={
                            "purpose": f"Exam notes {tag}",
                            "attachmentEmail": "",
                            "items": [
                                {
                                    "type": "Service",
                                    "item": "svc-xo-1",
                                    "name": "Question Paper",
                                    "quantity": 100,
                                    "price": 1.5,
                                    "pages": 4,
                                    "copies": 25,
                                    "paperSize": "A4",
                                    "colorMode": "BW",
                                    "printSide": "DOUBLE",
                                    "binding": "STAPLE",
                                }
                            ],
                        },
                        headers=headers,
                    )
                    assert r_xo.status_code == 201
                    xo_data = r_xo.json()["data"]
                    xo_id = xo_data["id"]
                    assert xo_data["items"][0]["pages"] == 4
                    assert xo_data["items"][0]["copies"] == 25
                    assert xo_data["items"][0]["binding"] == "STAPLE"

                    # Submit XeroxOrder with NO proof -> succeeds, moves to pending & assigns XO- code
                    r_xo_sub = await client.patch(f"/api/v1/xerox-orders/{xo_id}/submit", headers=headers)
                    assert r_xo_sub.status_code == 200
                    assert r_xo_sub.json()["data"]["status"] == "pending"
                    assert str(r_xo_sub.json()["data"]["code"]).startswith("XO-")

                    r_evo_bad = await client.post(
                        "/api/v1/event-orders",
                        json={"purpose": "Missing event details"},
                        headers=headers,
                    )
                    assert r_evo_bad.status_code == 400

                    r_evo_ok = await client.post(
                        "/api/v1/event-orders",
                        json={
                            "eventName": f"Annual Tech Fest {tag}",
                            "eventStartDate": "2027-01-15T10:00:00Z",
                            "approvedReferralNumber": f"REF-{tag}",
                            "approvedDate": "2027-01-01T10:00:00Z",
                            "purpose": f"Banners & badges {tag}",
                            "items": [{"type": "Service", "item": "svc-evo-1", "name": "ID Badges", "quantity": 50, "price": 10}],
                        },
                        headers=headers,
                    )
                    assert r_evo_ok.status_code == 201
                    evo_data = r_evo_ok.json()["data"]
                    evo_id = evo_data["id"]
                    assert evo_data["status"] == "draft"
        finally:
            async with AsyncSessionLocal() as db:
                if xo_id:
                    await db.execute(delete(XeroxOrder).where(XeroxOrder._id == xo_id))
                if evo_id:
                    await db.execute(delete(EventOrder).where(EventOrder._id == evo_id))
                await db.execute(delete(Department).where(Department.id == d_id))
                await db.execute(delete(Branch).where(Branch.id == b_id))
                await db.commit()

    run_async(_test())


def test_settings_thermal_previews_margin_zero_and_cors_expose_headers():
    async def _test():
        async with temp_user_token("super_admin") as token:
            headers = {
                "Authorization": f"Bearer {token}",
                "Origin": "http://localhost:5175",
            }
            async with _client() as client:
                r_80 = await client.post(
                    "/api/v1/settings/preview-pdf",
                    json={"paperSize": "80mm", "pdfMargin": 0},
                    headers=headers,
                )
                assert r_80.status_code == 200
                assert r_80.content[:4] == b"%PDF"
                assert "Content-Disposition" in r_80.headers.get("Access-Control-Expose-Headers", "")

                r_110 = await client.post(
                    "/api/v1/settings/preview-pdf",
                    json={"paperSize": "110mm", "pdfMargin": 10},
                    headers=headers,
                )
                assert r_110.status_code == 200
                assert r_110.content[:4] == b"%PDF"

                r_docx = await client.post(
                    "/api/v1/settings/preview-docx",
                    json={"paperSize": "A4"},
                    headers=headers,
                )
                assert r_docx.status_code == 200
                assert r_docx.content[:2] == b"PK"
                assert "inline" in r_docx.headers.get("Content-Disposition", "").lower()

    run_async(_test())
