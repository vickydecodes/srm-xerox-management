from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.staticfiles import StaticFiles

from slowapi.middleware import SlowAPIMiddleware

from app.config.settings import settings
from app.config.storage import UPLOAD_DIR
from app.core.middlewares.exception import register_exception_handlers
from app.core.middlewares.maintenance import MaintenanceMiddleware
from app.core.middlewares.rate_limit import limiter
from app.core.middlewares.request_id import RequestIDMiddleware
from app.modules.auth.router import router as auth_router
from app.modules.bill.router import router as bill_router
from app.modules.branch.router import router as branch_router
from app.modules.credit.router import router as credit_router
from app.modules.dashboard.router import router as dashboard_router
from app.modules.department.router import router as department_router
from app.modules.health.router import router as health_router
from app.modules.inventory_product.router import router as inventory_product_router
from app.modules.order.router import (
    event_order_router,
    order_router,
    xerox_order_router,
)
from app.modules.product.router import router as product_router
from app.modules.search.router import router as search_router
from app.modules.service.router import router as service_router
from app.modules.setting.router import router as setting_router
from app.modules.shop.router import router as shop_router
from app.modules.user.router import router as user_router

app = FastAPI(
    title="SRM Xerox Management API",
    version="2.0.0",
)

app.state.limiter = limiter
register_exception_handlers(app)

app.add_middleware(SlowAPIMiddleware)
app.add_middleware(MaintenanceMiddleware)
app.add_middleware(RequestIDMiddleware)
app.add_middleware(GZipMiddleware, minimum_size=1000)

origins = [origin.strip() for origin in settings.CORS_ORIGIN.split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins or ["http://localhost:5175"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(auth_router)
app.include_router(branch_router)
app.include_router(department_router)
app.include_router(shop_router)
app.include_router(user_router)
app.include_router(product_router)
app.include_router(service_router)
app.include_router(inventory_product_router)
app.include_router(setting_router)
app.include_router(search_router)
app.include_router(order_router)
app.include_router(event_order_router)
app.include_router(xerox_order_router)
app.include_router(bill_router)
app.include_router(credit_router)
app.include_router(dashboard_router)

app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

