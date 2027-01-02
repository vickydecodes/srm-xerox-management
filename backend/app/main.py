from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, ORJSONResponse

from slowapi.middleware import SlowAPIASGIMiddleware

from app.api.v1.router import api_v1_router
from app.config.database import engine
from app.config.settings import settings
from app.config.storage import UPLOAD_DIR
from app.core.dependencies.auth import get_current_user
from app.core.exceptions import register_exception_handlers
from app.core.middlewares.csrf import CSRFMiddleware
from app.core.middlewares.maintenance import MaintenanceMiddleware
from app.core.middlewares.rate_limit import limiter
from app.core.middlewares.request_id import RequestIDMiddleware
from app.core.middlewares.security_headers import SecurityHeadersMiddleware
from app.modules.health.router import router as health_router


@asynccontextmanager
async def lifespan(_app: FastAPI):
    yield
    await engine.dispose()


_is_prod = settings.NODE_ENV.lower() == "production"

app = FastAPI(
    title="SRM Xerox Management API",
    version="2.0.0",
    lifespan=lifespan,
    default_response_class=ORJSONResponse,
    docs_url=None if _is_prod else "/docs",
    redoc_url=None if _is_prod else "/redoc",
    openapi_url=None if _is_prod else "/openapi.json",
)

app.state.limiter = limiter
register_exception_handlers(app)

app.add_middleware(SlowAPIASGIMiddleware)
app.add_middleware(MaintenanceMiddleware)
app.add_middleware(CSRFMiddleware)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RequestIDMiddleware)
app.add_middleware(GZipMiddleware, minimum_size=1000)

origins = [origin.strip() for origin in settings.CORS_ORIGIN.split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins or ["http://localhost:5175"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)

app.include_router(health_router)
app.include_router(api_v1_router)

@app.get("/uploads/{file_path:path}")
async def serve_upload(file_path: str, _user: dict = Depends(get_current_user)):
    base_dir = UPLOAD_DIR.resolve()
    target = (base_dir / file_path).resolve()
    if not target.is_relative_to(base_dir) or not target.is_file():
        raise HTTPException(status_code=404, detail="File not found")

    return FileResponse(target, headers={"X-Content-Type-Options": "nosniff"})
