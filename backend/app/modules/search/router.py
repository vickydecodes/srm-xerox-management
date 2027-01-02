from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.database import get_db
from app.core.dependencies.auth import get_current_user
from app.core.utils.response import send_success
from app.modules.search import service

router = APIRouter(prefix="/api/v1/searches", tags=["Search"])


@router.get("/products")
async def search_products(
    q: str = Query("", alias="q"),
    query: str = Query("", alias="query"),
    orderType: str | None = Query(None),
    isWorkOrder: bool | None = Query(None),
    _user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    term = query or q
    items = await service.search_products(
        db, query=term, order_type=orderType, is_work_order=isWorkOrder
    )
    return send_success("Search results retrieved successfully", items)
