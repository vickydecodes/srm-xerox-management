import hmac
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from fastapi.responses import JSONResponse

from app.config.settings import settings

_BYPASS_PATHS = ("/", "/health", "/ready", "/api/v1/health")


class MaintenanceMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        if settings.MAINTENANCE_MODE and request.url.path not in _BYPASS_PATHS:
            bypass_key = settings.MAINTENANCE_BYPASS_KEY
            provided = request.headers.get("X-Maintenance-Bypass") or ""
            if bypass_key and hmac.compare_digest(provided, bypass_key):
                return await call_next(request)
            return JSONResponse(
                status_code=503,
                headers={"Retry-After": "3600"},
                content={
                    "success": False,
                    "status": "maintenance",
                    "message": "Server is currently under maintenance. Please try again later.",
                },
            )
        return await call_next(request)
