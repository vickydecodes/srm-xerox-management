"""
Safe, idempotent seed script for SRM Xerox Management (FastAPI).
Ensures default Setting exists without modifying any existing records.
Usage:
    python -m app.scripts.seed
"""
import asyncio
from sqlalchemy import func, select

from app.config.database import AsyncSessionLocal, engine
from app.modules.branch.models import Branch
from app.modules.department.models import Department
from app.modules.setting.models import Setting
from app.modules.shop.models import Shop
from app.modules.user.models import User


async def run_seed() -> None:
    try:
        async with AsyncSessionLocal() as db:
            setting = (await db.execute(select(Setting).limit(1))).scalar_one_or_none()
            if not setting:
                db.add(Setting(srmCollegeEmail="srm.xerox@srmist.edu.in"))
                await db.commit()
                print("Created default Setting row.")
            else:
                print("Default Setting row already exists.")

            for label, model in (
                ("Branch", Branch),
                ("Department", Department),
                ("Shop", Shop),
                ("User", User),
            ):
                count = (await db.execute(select(func.count()).select_from(model))).scalar() or 0
                print(f"  {label}: {count}")
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(run_seed())
