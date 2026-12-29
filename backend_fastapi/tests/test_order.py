import asyncio
import httpx
from sqlalchemy import select

from app.config.database import AsyncSessionLocal, engine
from app.core.dependencies.auth import create_access_token
from app.main import app
from app.modules.branch.models import Branch
from app.modules.shop.models import Shop
from app.modules.user.models import User
from tests.helpers import temp_user_token


def _run(coro):
    async def runner():
        try:
            return await coro
        finally:
            await engine.dispose()

    return asyncio.run(runner())


async def _get_super_admin_id_and_token() -> tuple[str, str]:
    async with AsyncSessionLocal() as db:
        res = await db.execute(select(User).where(User.role == "super_admin").limit(1))
        user = res.scalar_one()
        return user.id, create_access_token({"id": user.id, "role": user.role, "active": True})


def test_order_full_workflow_and_aliases():
    async def scenario():
        uid, token = await _get_super_admin_id_and_token()
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            headers = {"Authorization": f"Bearer {token}"}

            # 1. Create draft order
            create_res = await client.post(
                "/api/v1/orders",
                headers=headers,
                json={
                    "orderType": "XEROX_ORDER",
                    "purpose": "Pytest Order Workflow",
                    "attachmentEmail": "test@srmist.edu.in",
                    "items": [],
                },
            )
            assert create_res.status_code == 201, create_res.text
            order_id = create_res.json()["data"]["_id"]
            assert create_res.json()["data"]["status"] == "draft"

            # 2. Verify all 3 route prefixes work
            for prefix in ("/api/v1/orders", "/api/v1/event-orders", "/api/v1/xerox-orders"):
                list_res = await client.get(f"{prefix}?limit=5", headers=headers)
                assert list_res.status_code == 200, f"{prefix}: {list_res.text}"

            # 3. Submit without proofs -> 400
            fail_submit = await client.patch(f"/api/v1/orders/{order_id}/submit", headers=headers)
            assert fail_submit.status_code == 400

            # 4. Upload proof (small PNG bytes)
            upload_res = await client.post(
                f"/api/v1/orders/{order_id}/proofs",
                headers=headers,
                files={"proofs": ("proof.png", b"\x89PNG\r\n\x1a\nfake", "image/png")},
            )
            assert upload_res.status_code == 200, upload_res.text
            assert len(upload_res.json()["data"]["proofs"]) == 1

            # 5. Submit -> pending
            sub_res = await client.patch(f"/api/v1/orders/{order_id}/submit", headers=headers)
            assert sub_res.status_code == 200, sub_res.text
            assert sub_res.json()["data"]["status"] == "pending"

            # 6. Manager (same branch) approves xerox order -> Shop Admin fulfills (in-progress -> ready -> delivered)
            order_branch = sub_res.json()["data"]["branch"]["_id"]
            async with AsyncSessionLocal() as db:
                other_branch = (
                    await db.execute(select(Branch.id).where(Branch.id != order_branch).limit(1))
                ).scalar_one_or_none()
                shop_id = (await db.execute(select(Shop.id).limit(1))).scalar_one_or_none()

            async with (
                temp_user_token("manager", branch=order_branch) as mgr_tok,
                temp_user_token("manager", branch=other_branch) as wrong_mgr_tok,
                temp_user_token("shop_admin", shop=shop_id) as shop_tok,
            ):
                mgr_headers = {"Authorization": f"Bearer {mgr_tok}"}
                wrong_branch_mgr = {"Authorization": f"Bearer {wrong_mgr_tok}"}
                shop_headers = {"Authorization": f"Bearer {shop_tok}"}

                # Wrong branch manager -> 403
                assert (
                    await client.patch(
                        f"/api/v1/orders/{order_id}/branch-approve",
                        headers=wrong_branch_mgr,
                        json={"status": "approved"},
                    )
                ).status_code == 403

                ba_res = await client.patch(
                    f"/api/v1/orders/{order_id}/branch-approve",
                    headers=mgr_headers,
                    json={"status": "approved", "verifyProofs": True},
                )
                assert ba_res.status_code == 200, ba_res.text
                assert ba_res.json()["data"]["branchAdminApproval"]["status"] == "approved"

                # Super admin approval is NOT required once manager approved -> shop_admin can move directly to in-progress
                ip_res = await client.patch(f"/api/v1/orders/{order_id}/in-progress", headers=shop_headers)
                assert ip_res.status_code == 200, ip_res.text
                assert ip_res.json()["data"]["status"] == "in_progress"

                rp_res = await client.patch(f"/api/v1/orders/{order_id}/ready-for-pickup", headers=shop_headers)
                assert rp_res.status_code == 200, rp_res.text
                assert rp_res.json()["data"]["status"] == "ready_for_pickup"

                deliv_res = await client.patch(f"/api/v1/orders/{order_id}/delivered", headers=shop_headers)
                assert deliv_res.status_code == 200, deliv_res.text
                assert deliv_res.json()["data"]["status"] == "delivered"

            # 7. Cleanup: soft delete -> retrieve -> permanent erase
            del_res = await client.delete(f"/api/v1/orders/{order_id}", headers=headers)
            assert del_res.status_code == 200
            ret_res = await client.put(f"/api/v1/orders/{order_id}/retrieve", headers=headers)
            assert ret_res.status_code == 200
            erase_res = await client.delete(f"/api/v1/orders/{order_id}/erase", headers=headers)
            assert erase_res.status_code == 200

    _run(scenario())
