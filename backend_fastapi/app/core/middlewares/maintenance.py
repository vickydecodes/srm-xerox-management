import os
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from fastapi.responses import JSONResponse


class MaintenanceMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        if os.getenv("MAINTENANCE_MODE", "false").lower() == "true":
            if request.url.path not in ("/health", "/ready"):
                return JSONResponse(
                    status_code=503,
                    content={
                        "success": False,
                        "message": "Server is currently under maintenance. Please try again later.",
                    },
                )
        return await call_next(request)
