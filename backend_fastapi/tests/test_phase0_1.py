import asyncio
import httpx
import pytest
from fastapi import HTTPException

from app.config.database import engine
from app.core.dependencies.access import get_scope_filter
from app.main import app


def _run(coro):
    async def _wrapper():
        try:
            return await coro
        finally:
            await engine.dispose()

    return asyncio.run(_wrapper())


def test_health_and_ready():
    async def _test():
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:
            h = await client.get("/health")
            assert h.status_code == 200
            assert h.json() == {"status": "ok"}
            assert h.headers.get("X-Request-ID")

            r = await client.get("/ready")
            assert r.status_code == 200
            assert r.json()["database"] == "connected"

    _run(_test())


def test_auth_login_me_logout_contract():
    async def _test():
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:
            # Unauthenticated /me returns 401
            unauth = await client.get("/api/v1/auths/me")
            assert unauth.status_code == 401
            assert unauth.json()["success"] is False

            # Wrong password returns 401
            bad = await client.post(
                "/api/v1/auths/login",
                json={"login_id": "CHAIRMAN001", "password": "wrongpassword"},
            )
            assert bad.status_code == 401

            # Valid login returns Node-compatible flat { ...user, token }
            ok = await client.post(
                "/api/v1/auths/login",
                json={"login_id": "CHAIRMAN001", "password": "Admin@123"},
            )
            assert ok.status_code == 200
            body = ok.json()
            assert body["success"] is True
            assert body["data"]["login_id"] == "CHAIRMAN001"
            assert body["data"]["role"] == "super_admin"
            assert body["data"]["token"]
            assert "password" not in body["data"]

            # /me works with Bearer token (fresh client without cookie)
            token = body["data"]["token"]
            async with httpx.AsyncClient(
                transport=httpx.ASGITransport(app=app), base_url="http://test"
            ) as bearer_client:
                me = await bearer_client.get(
                    "/api/v1/auths/me",
                    headers={"Authorization": f"Bearer {token}"},
                )
                assert me.status_code == 200
                assert me.json()["data"]["login_id"] == "CHAIRMAN001"

            # Logout clears cookie
            out = await client.post("/api/v1/auths/logout")
            assert out.status_code == 200

    _run(_test())


def test_fail_closed_rbac_scoping():
    assert get_scope_filter({"role": "super_admin"}) == {}
    assert get_scope_filter({"role": "shop_admin", "shop": "s1"}) == {"shop": "s1"}
    assert get_scope_filter({"role": "branch_admin", "branch": "b1"}) == {"branch": "b1"}
    assert get_scope_filter({"role": "manager", "branch": "b1"}) == {"branch": "b1"}
    assert get_scope_filter(
        {"role": "department_admin", "branch": "b1", "department": "d1"}
    ) == {"branch": "b1", "department": "d1"}

    for bad_user in [
        {"role": "shop_admin"},
        {"role": "branch_admin"},
        {"role": "manager"},
        {"role": "department_admin", "branch": "b1"},
    ]:
        with pytest.raises(HTTPException) as exc_info:
            get_scope_filter(bad_user)
        assert exc_info.value.status_code == 403
