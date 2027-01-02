from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded
from sqlalchemy.exc import DataError, IntegrityError
from starlette.exceptions import HTTPException as StarletteHTTPException
from app.config.logging import logger
from app.config.settings import settings


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(StarletteHTTPException)
    async def http_exception_handler(request: Request, exc: StarletteHTTPException):
        if isinstance(exc.detail, dict):
            content = {
                "success": False,
                "message": str(exc.detail.get("message") or "Request failed"),
                **{k: v for k, v in exc.detail.items() if k != "message"},
            }
        else:
            content = {"success": False, "message": str(exc.detail)}
        return JSONResponse(
            status_code=exc.status_code,
            content=content,
            headers=getattr(exc, "headers", None),
        )

    @app.exception_handler(IntegrityError)
    async def integrity_error_handler(request: Request, exc: IntegrityError):
        sqlstate = getattr(exc.orig, "sqlstate", None) or getattr(exc.orig, "pgcode", None)
        if sqlstate == "23505":
            return JSONResponse(
                status_code=409,
                content={
                    "success": False,
                    "message": "Record already exists",
                    "code": "DUPLICATE_KEY",
                },
            )
        if sqlstate in ("23502", "23514"):
            return JSONResponse(
                status_code=400,
                content={
                    "success": False,
                    "message": "Invalid or missing required database field",
                },
            )
        return JSONResponse(
            status_code=409,
            content={
                "success": False,
                "message": "Record already exists or violates a database constraint",
            },
        )

    @app.exception_handler(DataError)
    async def data_error_handler(request: Request, exc: DataError):
        return JSONResponse(
            status_code=400,
            content={
                "success": False,
                "message": "Invalid data format",
            },
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError):
        errors = []
        for err in exc.errors():
            loc_parts = [str(x) for x in err.get("loc", []) if str(x) not in ("body", "query", "path")]
            errors.append({"field": ".".join(loc_parts), "message": err.get("msg", "")})
        joined = ", ".join(e["message"] for e in errors if e.get("message")) or "Validation failed"
        return JSONResponse(
            status_code=400,
            content={
                "success": False,
                "message": joined,
                "errors": errors,
            },
        )

    @app.exception_handler(RateLimitExceeded)
    def rate_limit_handler(request: Request, exc: RateLimitExceeded):
        is_login = request.url.path.rstrip("/").endswith("/auths/login")
        msg = (
            "Too many login attempts, please try again after 15 minutes"
            if is_login
            else "Too many requests, please try again later"
        )
        return JSONResponse(
            status_code=429,
            content={"success": False, "message": msg},
            headers={"Retry-After": "900"},
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception):
        request_id = getattr(request.state, "request_id", None)
        logger.exception(
            f"Unhandled error on {request.method} {request.url.path}",
            extra={"request_id": request_id},
        )
        headers: dict[str, str] = {}
        if request_id:
            headers["X-Request-ID"] = request_id
        origin = request.headers.get("origin")
        allowed = {o.strip().rstrip("/") for o in settings.CORS_ORIGIN.split(",") if o.strip()}
        if origin and origin.rstrip("/") in allowed:
            headers["Access-Control-Allow-Origin"] = origin
            headers["Access-Control-Allow-Credentials"] = "true"
        return JSONResponse(
            status_code=500,
            content={"success": False, "message": "Internal server error"},
            headers=headers or None,
        )
