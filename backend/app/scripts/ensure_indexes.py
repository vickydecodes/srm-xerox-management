"""
Idempotent PostgreSQL index creation for hot filter & RBAC columns.
Safe to run multiple times (CREATE INDEX IF NOT EXISTS).
Usage:
    python -m app.scripts.ensure_indexes
"""
import asyncio
from sqlalchemy import text
from app.config.database import engine

INDEX_STATEMENTS = [
    'CREATE INDEX IF NOT EXISTS "EventOrder_branch_idx" ON "EventOrder" (branch)',
    'CREATE INDEX IF NOT EXISTS "EventOrder_department_idx" ON "EventOrder" (department)',
    'CREATE INDEX IF NOT EXISTS "EventOrder_shop_idx" ON "EventOrder" (shop)',
    'CREATE INDEX IF NOT EXISTS "EventOrder_deleted_status_createdAt_idx" ON "EventOrder" (deleted, status, "createdAt")',
    'CREATE INDEX IF NOT EXISTS "CreditPayment_department_idx" ON "CreditPayment" (department)',
    'CREATE INDEX IF NOT EXISTS "Department_branch_idx" ON "Department" (branch)',
    'CREATE INDEX IF NOT EXISTS "InventoryProduct_product_idx" ON "InventoryProduct" (product)',
    'CREATE INDEX IF NOT EXISTS "User_role_idx" ON "User" (role)',
    'CREATE INDEX IF NOT EXISTS "User_branch_idx" ON "User" (branch)',
    'CREATE INDEX IF NOT EXISTS "User_department_idx" ON "User" (department)',
    'CREATE INDEX IF NOT EXISTS "User_shop_idx" ON "User" (shop)',
]


async def ensure_indexes() -> None:
    try:
        async with engine.begin() as conn:
            for stmt in INDEX_STATEMENTS:
                await conn.execute(text(stmt))
        print(f"Verified/created {len(INDEX_STATEMENTS)} PostgreSQL indexes.")
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(ensure_indexes())
