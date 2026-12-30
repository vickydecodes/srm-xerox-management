from datetime import datetime, timezone
from typing import Any
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.setting.models import Setting


def serialize_setting(s: Setting) -> dict[str, Any]:
    return {
        "_id": s.id,
        "id": s.id,
        "shop": s.shop,
        "srmCollegeEmail": s.srmCollegeEmail,
        "pdfTitle": s.pdfTitle,
        "pdfPaperSize": s.pdfPaperSize,
        "pdfMargin": float(s.pdfMargin) if s.pdfMargin is not None else 30.0,
        "pdfLogoSize": float(s.pdfLogoSize) if s.pdfLogoSize is not None else 45.0,
        "pdfCustomWidth": float(s.pdfCustomWidth) if s.pdfCustomWidth is not None else 80.0,
        "pdfCustomHeight": float(s.pdfCustomHeight) if s.pdfCustomHeight is not None else 200.0,
        "createdAt": s.createdAt.isoformat() if s.createdAt else None,
        "updatedAt": s.updatedAt.isoformat() if s.updatedAt else None,
    }


async def get_settings(db: AsyncSession, shop_id: str | None = None) -> Setting:
    if shop_id:
        row = (
            await db.execute(select(Setting).where(Setting.shop == shop_id))
        ).scalar_one_or_none()
        if row:
            return row

    global_row = (
        await db.execute(select(Setting).where(Setting.shop.is_(None)))
    ).scalar_one_or_none()
    if global_row:
        return global_row

    # Create default global setting if table is empty
    default_setting = Setting(shop=None)
    db.add(default_setting)
    await db.commit()
    await db.refresh(default_setting)
    return default_setting


async def update_settings(
    db: AsyncSession, data: dict[str, Any], shop_id: str | None = None
) -> Setting:
    target_shop = shop_id or None
    if target_shop:
        row = (
            await db.execute(select(Setting).where(Setting.shop == target_shop))
        ).scalar_one_or_none()
    else:
        row = (
            await db.execute(select(Setting).where(Setting.shop.is_(None)))
        ).scalar_one_or_none()

    if not row:
        row = Setting(shop=target_shop)
        db.add(row)

    for key, value in data.items():
        if key == "shop":
            continue
        if value is not None and hasattr(row, key):
            setattr(row, key, value)
    row.updatedAt = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(row)
    return row
