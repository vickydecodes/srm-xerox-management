import asyncio
import httpx
from sqlalchemy import select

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
        async with AsyncSessionLocal() as db:
            sa = (await db.execute(select(User).where(User.role == "super_admin").limit(1))).scalar_one()
            bill = (await db.execute(select(Bill).limit(1))).scalar_one()
            dept = (await db.execute(select(Department).limit(1))).scalar_one()
            order = (await db.execute(select(Order).limit(1))).scalar_one()
            eo = (await db.execute(select(EventOrder).limit(1))).scalar_one()
            xo = (await db.execute(select(XeroxOrder).limit(1))).scalar_one()
            token = create_access_token({"id": sa.id, "role": "super_admin", "active": True})
            bill_id, dept_id, order_id, eo_id, xo_id = bill.id, dept.id, order._id, eo._id, xo._id

        headers = {"Authorization": f"Bearer {token}"}
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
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

    _run(scenario())
