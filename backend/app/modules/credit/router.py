from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.database import get_db
from app.core.constants.roles import Role
from app.core.dependencies.access import require_roles
from app.core.dependencies.auth import get_current_user
from app.core.utils.response import send_created, send_paginated, send_success
from app.modules.credit import service
from app.modules.credit.schemas import CreateCreditPaymentSchema, UpdateCreditPaymentSchema

router = APIRouter(prefix="/api/v1/credits", tags=["Credits"])


@router.post("")
async def create_credit_payment(
    payload: CreateCreditPaymentSchema,
    current_user: dict[str, Any] = Depends(require_roles(Role.SHOP_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    cp = await service.create_credit_payment(db, payload.model_dump(), current_user["id"])
    return send_created("Credit Payment", cp)


@router.get("")
async def get_all_credit_payments(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    full: bool = Query(False),
    search: str | None = Query(None),
    sortBy: str = Query("createdAt"),
    order: str | None = Query(None),
    sortOrder: str = Query("desc"),
    department: str | None = Query(None),
    paymentMethod: str | None = Query(None),
    paidBy: str | None = Query(None),
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await service.get_all_credit_payments(
        db,
        current_user,
        page=page,
        limit=limit,
        full=full,
        search=search,
        sort_by=sortBy,
        sort_order=order or sortOrder,
        department=department,
        payment_method=paymentMethod,
        paid_by=paidBy,
    )
    return send_paginated("credit payment", result["data"], result["total"], result["page"], result["limit"])


@router.get("/{cp_id}")
async def get_credit_payment_by_id(
    cp_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    cp = await service.get_credit_payment_by_id(db, cp_id)
    if not cp:
        raise HTTPException(status_code=404, detail="Credit payment not found")
    return send_success("Credit payment fetched successfully", cp)


@router.put("/{cp_id}")
async def update_credit_payment(
    cp_id: str,
    payload: UpdateCreditPaymentSchema,
    current_user: dict[str, Any] = Depends(require_roles(Role.SHOP_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    cp = await service.update_credit_payment(db, cp_id, payload.model_dump(exclude_unset=True))
    if not cp:
        raise HTTPException(status_code=404, detail="Credit payment not found")
    return send_success("Credit payment updated successfully", cp)
