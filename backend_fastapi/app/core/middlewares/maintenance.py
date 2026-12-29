from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from fastapi.responses import JSONResponse

from app.config.settings import settings


class MaintenanceMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        if settings.MAINTENANCE_MODE:
            if request.url.path not in ("/health", "/ready"):
                return JSONResponse(
                    status_code=503,
                    content={
                        "success": False,
                        "message": "Server is currently under maintenance. Please try again later.",
                    },
                )
        return await call_next(request)
