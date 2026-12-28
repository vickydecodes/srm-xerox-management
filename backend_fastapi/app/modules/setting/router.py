from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.database import get_db
from app.core.dependencies.auth import get_current_user
from app.core.utils.response import send_success
from app.modules.setting import schemas, service

router = APIRouter(prefix="/api/v1/settings", tags=["Settings"])


@router.get("")
async def get_settings(
    shop: str | None = Query(None),
    _user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    setting = await service.get_settings(db, shop_id=shop)
    return send_success("Settings retrieved successfully", service.serialize_setting(setting))


@router.put("")
async def update_settings(
    payload: schemas.SettingUpdate,
    shop: str | None = Query(None),
    _user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    setting = await service.update_settings(
        db, payload.model_dump(exclude_unset=True), shop_id=shop
    )
    return send_success("Settings updated successfully", service.serialize_setting(setting))
