"""Atomic PostgreSQL Counter helper matching the legacy Counter model."""

import uuid
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession


async def next_counter_value(db: AsyncSession, key: str) -> int:
    """Atomically increment and return the sequence value for a Counter key."""
    seq = (
        await db.execute(
            text(
                'INSERT INTO "Counter" ("_id", "key", "value") '
                "VALUES (:id, :key, 1) "
                'ON CONFLICT ("key") DO UPDATE SET "value" = "Counter"."value" + 1 '
                'RETURNING "value"'
            ),
            {"id": str(uuid.uuid4()), "key": key},
        )
    ).scalar_one()
    return int(seq)


async def next_counter_code(db: AsyncSession, key: str, prefix: str, pad: int = 3) -> str:
    """Generate a zero-padded sequential code like B-001, P-001, S-001, SHOP-001."""
    seq = await next_counter_value(db, key)
    return f"{prefix}{seq:0{pad}d}"
