import asyncio
import uuid
import httpx
from sqlalchemy import delete, select

from app.config.database import AsyncSessionLocal, engine
from app.core.dependencies.auth import create_access_token
from app.main import app
from app.modules.bill.models import Bill
from app.modules.department.models import Department
from app.modules.order.models import EventOrder, Order, XeroxOrder
from app.modules.user.models import User


def _run(coro):
    async def runner():
        try:
            return await coro
        finally:
            await engine.dispose()

    return asyncio.run(runner())


def test_all_pdf_and_docx_exports():
    async def scenario():
        created_order_id = None
        created_eo_id = None
        created_xo_id = None

        async with AsyncSessionLocal() as db:
            sa = (await db.execute(select(User).where(User.role == "super_admin").limit(1))).scalar_one()
            bill = (await db.execute(select(Bill).limit(1))).scalar_one()
            dept = (await db.execute(select(Department).limit(1))).scalar_one()
            order = (await db.execute(select(Order).limit(1))).scalar_one_or_none()
            eo = (await db.execute(select(EventOrder).limit(1))).scalar_one_or_none()
            xo = (await db.execute(select(XeroxOrder).limit(1))).scalar_one_or_none()
            token = create_access_token({"id": sa.id, "role": "super_admin", "active": True})
            bill_id, dept_id = bill.id, dept.id
            order_id = order._id if order else None
            eo_id = eo._id if eo else None
            xo_id = xo._id if xo else None

        headers = {"Authorization": f"Bearer {token}"}
        transport = httpx.ASGITransport(app=app)
        try:
            async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
                tag = uuid.uuid4().hex[:6].upper()
                if not order_id:
                    r = await client.post(
                        "/api/v1/orders",
                        headers=headers,
                        json={
                            "orderType": "XEROX_ORDER",
                            "purpose": f"Export Test Order {tag}",
                            "attachmentEmail": "export@srmist.edu.in",
                            "items": [{"type": "Service", "item": "svc-exp-1", "name": "Print", "quantity": 1, "price": 10}],
                        },
                    )
                    assert r.status_code == 201, r.text
                    order_id = created_order_id = r.json()["data"]["_id"]

                if not eo_id:
                    r = await client.post(
                        "/api/v1/event-orders",
                        headers=headers,
                        json={
                            "eventName": f"Export Test Event {tag}",
                            "eventStartDate": "2027-01-15T10:00:00Z",
                            "approvedReferralNumber": f"EXP-REF-{tag}",
                            "approvedDate": "2027-01-01T10:00:00Z",
                            "purpose": f"Export Test Event {tag}",
                            "items": [{"type": "Service", "item": "svc-exp-2", "name": "Banner", "quantity": 1, "price": 50}],
                        },
                    )
                    assert r.status_code == 201, r.text
                    eo_id = created_eo_id = r.json()["data"]["_id"]

                if not xo_id:
                    r = await client.post(
                        "/api/v1/xerox-orders",
                        headers=headers,
                        json={
                            "purpose": f"Export Test Xerox {tag}",
                            "attachmentEmail": "export@srmist.edu.in",
                            "items": [{"type": "Service", "item": "svc-exp-3", "name": "Notes", "quantity": 5, "price": 2}],
                        },
                    )
                    assert r.status_code == 201, r.text
                    xo_id = created_xo_id = r.json()["data"]["_id"]

                for url in (
                    f"/api/v1/bills/{bill_id}/pdf",
                    f"/api/v1/bills/department/{dept_id}/report/pdf",
                    f"/api/v1/orders/{order_id}/pdf",
                    f"/api/v1/event-orders/{eo_id}/pdf",
                    f"/api/v1/xerox-orders/{xo_id}/pdf",
                ):
                    r = await client.get(url, headers=headers)
                    assert r.status_code == 200, f"{url}: {r.text}"
                    assert r.headers["content-type"].startswith("application/pdf")
                    assert r.content.startswith(b"%PDF-")

                for url in (
                    f"/api/v1/bills/{bill_id}/docx",
                    f"/api/v1/bills/department/{dept_id}/report/docx",
                    f"/api/v1/orders/{order_id}/docx",
                    f"/api/v1/event-orders/{eo_id}/docx",
                    f"/api/v1/xerox-orders/{xo_id}/docx",
                ):
                    r = await client.get(url, headers=headers)
                    assert r.status_code == 200, f"{url}: {r.text}"
                    assert "wordprocessingml" in r.headers["content-type"]
                    assert r.content.startswith(b"PK")

                prev_pdf = await client.post(
                    "/api/v1/settings/preview-pdf",
                    headers=headers,
                    json={"srmCollegeEmail": "preview@srmist.edu.in"},
                )
                assert prev_pdf.status_code == 200, prev_pdf.text
                assert prev_pdf.content.startswith(b"%PDF-")

                prev_docx = await client.post(
                    "/api/v1/settings/preview-docx",
                    headers=headers,
                    json={"srmCollegeEmail": "preview@srmist.edu.in"},
                )
                assert prev_docx.status_code == 200, prev_docx.text
                assert prev_docx.content.startswith(b"PK")
        finally:
            if created_order_id or created_eo_id or created_xo_id:
                async with AsyncSessionLocal() as db:
                    if created_order_id:
                        await db.execute(delete(Order).where(Order._id == created_order_id))
                    if created_eo_id:
                        await db.execute(delete(EventOrder).where(EventOrder._id == created_eo_id))
                    if created_xo_id:
                        await db.execute(delete(XeroxOrder).where(XeroxOrder._id == created_xo_id))
                    await db.commit()

    _run(scenario())
