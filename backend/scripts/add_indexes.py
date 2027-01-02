"""Idempotent PostgreSQL index creation script matching ORM model indexes."""

import asyncio
from pathlib import Path
import sys

from sqlalchemy import text

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.config.database import engine

INDEX_STATEMENTS = [
    'CREATE INDEX IF NOT EXISTS ix_bill_deleted_created_at ON "Bill" (deleted, "createdAt" DESC)',
    'CREATE INDEX IF NOT EXISTS ix_bill_shop ON "Bill" (shop)',
    'CREATE INDEX IF NOT EXISTS ix_bill_branch ON "Bill" (branch)',
    'CREATE INDEX IF NOT EXISTS ix_bill_department_status ON "Bill" (department, status)',
    'CREATE INDEX IF NOT EXISTS ix_bill_item_bill ON "BillItem" (bill)',
    'CREATE INDEX IF NOT EXISTS ix_order_deleted_created_at ON "Order" (deleted, "createdAt" DESC)',
    'CREATE INDEX IF NOT EXISTS ix_order_branch_status ON "Order" (branch, status)',
    'CREATE INDEX IF NOT EXISTS ix_order_department ON "Order" (department)',
    'CREATE INDEX IF NOT EXISTS ix_user_branch ON "User" (branch)',
    'CREATE INDEX IF NOT EXISTS ix_department_branch ON "Department" (branch)',
    'CREATE INDEX IF NOT EXISTS ix_inventory_product_inv_prod ON "InventoryProduct" (inventory, product)',
]


async def main() -> None:
    try:
        async with engine.begin() as conn:
            for stmt in INDEX_STATEMENTS:
                await conn.execute(text(stmt))
                print(f"OK: {stmt}")
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
