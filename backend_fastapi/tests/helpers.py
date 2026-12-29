import asyncio
from contextlib import asynccontextmanager
import uuid
from sqlalchemy import delete, select

from app.config.database import AsyncSessionLocal, engine
from app.core.dependencies.auth import create_access_token
from app.modules.user.models import User


def run_async(coro):
    async def _wrapper():
        try:
            return await coro
        finally:
            await engine.dispose()

    return asyncio.run(_wrapper())


async def get_active_user_id() -> str:
    async with AsyncSessionLocal() as db:
        return (
            await db.execute(
                select(User.id)
                .where(User.role == "super_admin", User.active.is_(True), User.deleted.is_(False))
                .limit(1)
            )
        ).scalar_one()


@asynccontextmanager
async def temp_user_token(
    role: str,
    branch: str | None = None,
    department: str | None = None,
    shop: str | None = None,
):
    uid = str(uuid.uuid4())
    tag = uuid.uuid4().hex[:8].upper()
    async with AsyncSessionLocal() as db:
        u = User(
            id=uid,
            name=f"Temp {role} {tag}",
            login_id=f"TMP-{tag}",
            email=f"tmp-{tag.lower()}@test.edu",
            phone="9999999999",
            password="unused-test-hash",
            role=role,
            branch=branch,
            department=department,
            shop=shop,
            active=True,
            deleted=False,
        )
        db.add(u)
        await db.commit()
    try:
        yield create_access_token(
            {
                "id": uid,
                "role": role,
                "branch": branch or "",
                "department": department or "",
                "shop": shop or "",
                "active": True,
            }
        )
    finally:
        async with AsyncSessionLocal() as db:
            await db.execute(delete(User).where(User.id == uid))
            await db.commit()
