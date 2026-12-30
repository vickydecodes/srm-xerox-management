from fastapi import APIRouter

from app.modules.auth.router import router as auth_router
from app.modules.bill.router import router as bill_router
from app.modules.branch.router import router as branch_router
from app.modules.credit.router import router as credit_router
from app.modules.dashboard.router import router as dashboard_router
from app.modules.department.router import router as department_router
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

api_v1_router = APIRouter()

api_v1_router.include_router(auth_router)
api_v1_router.include_router(branch_router)
api_v1_router.include_router(department_router)
api_v1_router.include_router(shop_router)
api_v1_router.include_router(user_router)
api_v1_router.include_router(product_router)
api_v1_router.include_router(service_router)
api_v1_router.include_router(inventory_product_router)
api_v1_router.include_router(setting_router)
api_v1_router.include_router(search_router)
api_v1_router.include_router(order_router)
api_v1_router.include_router(event_order_router)
api_v1_router.include_router(xerox_order_router)
api_v1_router.include_router(bill_router)
api_v1_router.include_router(credit_router)
api_v1_router.include_router(dashboard_router)
