from urllib.parse import urlparse

from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request

from app.config.settings import settings

_MUTATING_METHODS = {"POST", "PUT", "PATCH", "DELETE"}


def _parse_origin(url: str) -> str:
    parsed = urlparse(url)
    if parsed.scheme and parsed.netloc:
        return f"{parsed.scheme}://{parsed.netloc}".lower()
    return ""


def _allowed_origins(request: Request) -> set[str]:
    allowed = {
        origin.strip().rstrip("/").lower()
        for origin in settings.CORS_ORIGIN.split(",")
        if origin.strip()
    }
    if not allowed:
        allowed.add("http://localhost:5175")
    self_origin = _parse_origin(str(request.base_url))
    if self_origin:
        allowed.add(self_origin)
    return allowed


def _forbidden(message: str) -> JSONResponse:
    return JSONResponse(
        status_code=403,
        content={"success": False, "message": message},
    )


class CSRFMiddleware(BaseHTTPMiddleware):
    """
    Protects cookie-authenticated state-changing requests against CSRF by
    verifying Origin / Referer / Sec-Fetch-Site headers against trusted origins.
    """

    async def dispatch(self, request: Request, call_next):
        if request.method not in _MUTATING_METHODS:
            return await call_next(request)

        auth_header = request.headers.get("Authorization") or ""
        if auth_header.startswith("Bearer ") or not request.cookies.get("access_token"):
            return await call_next(request)

        allowed = _allowed_origins(request)
        origin = request.headers.get("Origin")
        referer = request.headers.get("Referer")
        sec_fetch_site = (request.headers.get("Sec-Fetch-Site") or "").lower()

        if origin is not None:
            if origin.strip().rstrip("/").lower() not in allowed:
                return _forbidden("CSRF check failed: untrusted origin")
            return await call_next(request)

        if referer is not None:
            if _parse_origin(referer) not in allowed:
                return _forbidden("CSRF check failed: untrusted referer")
            return await call_next(request)

        if sec_fetch_site:
            if sec_fetch_site != "same-origin":
                return _forbidden("CSRF check failed: cross-site request blocked")
            return await call_next(request)

        if settings.NODE_ENV.lower() == "production":
            return _forbidden("CSRF check failed: missing Origin header")

        return await call_next(request)
