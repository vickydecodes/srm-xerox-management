"""Comprehensive tests for security headers, CSRF, Request-ID sanitization,
live DB auth invalidation, query token restriction, protected uploads,
maintenance mode, and global exception handlers.
"""

from __future__ import annotations

from unittest.mock import patch

import httpx
from sqlalchemy import update

from app.config.database import AsyncSessionLocal
from app.config.settings import settings
from app.main import app
from app.modules.user.models import User
from tests.helpers import run_async, temp_user_token


def _client() -> httpx.AsyncClient:
    return httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    )


def test_security_headers_and_request_id_sanitization():
    async def _test():
        async with _client() as client:
            r_ok = await client.get("/health", headers={"X-Request-ID": "req-abc-123"})
            assert r_ok.status_code == 200
            assert r_ok.headers.get("X-Request-ID") == "req-abc-123"
            assert r_ok.headers.get("X-Content-Type-Options") == "nosniff"
            assert r_ok.headers.get("X-Frame-Options") == "SAMEORIGIN"
            assert r_ok.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"

            bad_id = "bad-id-" + ("x" * 100)
            r_bad = await client.get("/health", headers={"X-Request-ID": bad_id})
            assert r_bad.status_code == 200
            returned_id = r_bad.headers.get("X-Request-ID", "")
            assert returned_id != bad_id
            assert len(returned_id) <= 64

    run_async(_test())


def test_exception_handler_404_and_405_format():
    async def _test():
        async with _client() as client:
            r404 = await client.get("/api/v1/definitely-not-a-real-route")
            assert r404.status_code == 404
            body = r404.json()
            assert body["success"] is False
            assert "message" in body

            r405 = await client.delete("/health")
            assert r405.status_code == 405
            body405 = r405.json()
            assert body405["success"] is False

    run_async(_test())


def test_csrf_protection_on_cookie_auth():
    async def _test():
        async with temp_user_token("super_admin") as token:
            async with _client() as client:
                r_blocked = await client.post(
                    "/api/v1/branches",
                    json={"name": "CSRF Test", "code": "CSRF1"},
                    cookies={"access_token": token},
                    headers={"Origin": "https://evil-attacker.example.com"},
                )
                assert r_blocked.status_code == 403

                r_bearer = await client.post(
                    "/api/v1/auths/logout",
                    headers={
                        "Authorization": f"Bearer {token}",
                        "Origin": "https://evil-attacker.example.com",
                    },
                )
                assert r_bearer.status_code == 200

    run_async(_test())


def test_live_db_auth_deactivation_and_role_sync():
    async def _test():
        async with temp_user_token("branch_admin") as token:
            async with _client() as client:
                r1 = await client.get(
                    "/api/v1/auths/me",
                    headers={"Authorization": f"Bearer {token}"},
                )
                assert r1.status_code == 200
                uid = r1.json()["data"]["id"]
                assert r1.json()["data"]["role"] == "branch_admin"

                async with AsyncSessionLocal() as db:
                    await db.execute(update(User).where(User.id == uid).values(role="manager"))
                    await db.commit()

                # Role changed in DB -> existing token immediately rejected with 401
                r2 = await client.get(
                    "/api/v1/auths/me",
                    headers={"Authorization": f"Bearer {token}"},
                )
                assert r2.status_code == 401

                # Restore role, then deactivate user -> also rejected with 401
                async with AsyncSessionLocal() as db:
                    await db.execute(
                        update(User).where(User.id == uid).values(role="branch_admin", active=False)
                    )
                    await db.commit()

                r3 = await client.get(
                    "/api/v1/auths/me",
                    headers={"Authorization": f"Bearer {token}"},
                )
                assert r3.status_code == 401

    run_async(_test())


def test_query_token_only_allowed_on_export_routes():
    async def _test():
        async with temp_user_token("super_admin") as token:
            async with _client() as client:
                r_me = await client.get(f"/api/v1/auths/me?token={token}")
                assert r_me.status_code == 401

                r_bills = await client.get(f"/api/v1/bills?token={token}")
                assert r_bills.status_code == 401

    run_async(_test())


def test_protected_uploads_and_path_traversal():
    async def _test():
        async with _client() as client:
            r_unauth = await client.get("/uploads/nonexistent.pdf")
            assert r_unauth.status_code == 401

        async with temp_user_token("super_admin") as token:
            async with _client() as client:
                r_missing = await client.get(
                    "/uploads/does-not-exist-file.pdf",
                    headers={"Authorization": f"Bearer {token}"},
                )
                assert r_missing.status_code == 404

                r_trav = await client.get(
                    "/uploads/..%2Fapp%2Fmain.py",
                    headers={"Authorization": f"Bearer {token}"},
                )
                assert r_trav.status_code == 404

    run_async(_test())


def test_maintenance_mode_and_bypass_key():
    async def _test():
        with (
            patch.object(settings, "MAINTENANCE_MODE", True),
            patch.object(settings, "MAINTENANCE_BYPASS_KEY", "secret-bypass-123"),
        ):
            async with _client() as client:
                assert (await client.get("/health")).status_code == 200
                assert (await client.get("/")).status_code == 200

                r_503 = await client.get("/api/v1/auths/me")
                assert r_503.status_code == 503
                assert r_503.headers.get("Retry-After") == "3600"
                assert r_503.json().get("status") == "maintenance"

                r_bypass = await client.get(
                    "/api/v1/auths/me",
                    headers={"X-Maintenance-Bypass": "secret-bypass-123"},
                )
                assert r_bypass.status_code == 401

                r_wrong = await client.get(
                    "/api/v1/auths/me",
                    headers={"X-Maintenance-Bypass": "wrong-key"},
                )
                assert r_wrong.status_code == 503

    run_async(_test())
