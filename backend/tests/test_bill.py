import asyncio
import httpx
from sqlalchemy import select

from app.config.database import AsyncSessionLocal, engine
from app.core.dependencies.auth import create_access_token
from app.main import app
from app.modules.department.models import Department
from app.modules.inventory_product.models import InventoryProduct
from app.modules.user.models import User


def _run(coro):
    async def runner():
        try:
            return await coro
        finally:
            await engine.dispose()

    return asyncio.run(runner())


def test_bill_stock_credit_and_report_lifecycle():
    async def scenario():
        async with AsyncSessionLocal() as db:
            user = (await db.execute(select(User).where(User.role == "super_admin").limit(1))).scalar_one()
            dept = (
                await db.execute(
                    select(Department).where(Department.deleted == False).limit(1)
                )
            ).scalar_one()
            inv = (
                await db.execute(
                    select(InventoryProduct).where(InventoryProduct.quantity >= 2).limit(1)
                )
            ).scalar_one()

            token = create_access_token({"id": user.id, "role": user.role, "active": True})
            dept_id = dept.id
            orig_credit = float(dept.outstandingCredit or 0.0)
            orig_bal = float(dept.creditBalance or 0.0)
            inv_id = inv.id
            orig_qty = int(inv.quantity)

        headers = {"Authorization": f"Bearer {token}"}
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            bill_id = None
            try:
                # 1. Insufficient stock check -> 400
                bad_res = await client.post(
                    "/api/v1/bills",
                    headers=headers,
                    json={
                        "paymentMethod": "CASH",
                        "items": [
                            {
                                "type": "InventoryProduct",
                                "item": inv_id,
                                "name": "Too Many",
                                "quantity": orig_qty + 999,
                                "price": 10.0,
                            }
                        ],
                    },
                )
                assert bad_res.status_code == 400, bad_res.text

                # 2. Direct CREDIT bill without order is rejected (400)
                bad_credit = await client.post(
                    "/api/v1/bills",
                    headers=headers,
                    json={
                        "paymentMethod": "CREDIT",
                        "department": dept_id,
                        "items": [
                            {
                                "type": "InventoryProduct",
                                "item": inv_id,
                                "name": "Pytest Item",
                                "quantity": 1,
                                "price": 25.0,
                            }
                        ],
                    },
                )
                assert bad_credit.status_code == 400, bad_credit.text

                # 3. Create direct CASH bill (deducts 1 stock, PAID)
                create_res = await client.post(
                    "/api/v1/bills",
                    headers=headers,
                    json={
                        "paymentMethod": "CASH",
                        "department": dept_id,
                        "items": [
                            {
                                "type": "InventoryProduct",
                                "item": inv_id,
                                "name": "Pytest Item",
                                "quantity": 1,
                                "price": 25.0,
                            }
                        ],
                        "discount": 0,
                        "tax": 0,
                    },
                )
                assert create_res.status_code == 201, create_res.text
                bill = create_res.json()["data"]
                bill_id = bill["_id"]
                assert bill["status"] == "PAID"
                assert bill["approvalStatus"] == "approved"
                assert bill["total"] == 25.0
                assert len(bill["items"]) == 1

                # Stock should be decremented by 1
                async with AsyncSessionLocal() as db:
                    inv_after = (
                        await db.execute(select(InventoryProduct).where(InventoryProduct.id == inv_id))
                    ).scalar_one()
                    assert inv_after.quantity == orig_qty - 1

                # 4. List, get by id, department list, and department report
                list_res = await client.get("/api/v1/bills?limit=5", headers=headers)
                assert list_res.status_code == 200, list_res.text

                get_res = await client.get(f"/api/v1/bills/{bill_id}", headers=headers)
                assert get_res.status_code == 200, get_res.text
                assert get_res.json()["data"]["_id"] == bill_id

                dept_list_res = await client.get(f"/api/v1/bills/department/{dept_id}", headers=headers)
                assert dept_list_res.status_code == 200, dept_list_res.text

                report_res = await client.get(
                    f"/api/v1/bills/department/{dept_id}/report", headers=headers
                )
                assert report_res.status_code == 200, report_res.text
                assert "summary" in report_res.json()["data"]
                assert "shopBreakdown" in report_res.json()["data"]

                # 5. Soft delete restores stock, retrieve deducts again
                del_res = await client.delete(f"/api/v1/bills/{bill_id}", headers=headers)
                assert del_res.status_code == 200
                async with AsyncSessionLocal() as db:
                    inv_restored = (
                        await db.execute(select(InventoryProduct).where(InventoryProduct.id == inv_id))
                    ).scalar_one()
                    assert inv_restored.quantity == orig_qty

                ret_res = await client.put(f"/api/v1/bills/{bill_id}/retrieve", headers=headers)
                assert ret_res.status_code == 200
                async with AsyncSessionLocal() as db:
                    inv_rededucted = (
                        await db.execute(select(InventoryProduct).where(InventoryProduct.id == inv_id))
                    ).scalar_one()
                    assert inv_rededucted.quantity == orig_qty - 1
            finally:
                if bill_id:
                    await client.delete(f"/api/v1/bills/{bill_id}/erase", headers=headers)
                # Restore original department credit values
                async with AsyncSessionLocal() as db:
                    d = (
                        await db.execute(select(Department).where(Department.id == dept_id))
                    ).scalar_one()
                    d.outstandingCredit = orig_credit
                    d.creditBalance = orig_bal
                    await db.commit()

    _run(scenario())
