from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.database import get_db
from app.config.logging import logger
from app.core.middlewares.rate_limit import limiter

router = APIRouter(tags=["Health"])


@router.get("/")
@limiter.exempt
async def root():
    return {"status": "ok", "message": "API is running"}


@router.get("/health")
@limiter.exempt
async def health_check():
    return {"status": "ok"}


@router.get("/ready")
@limiter.exempt
async def readiness_check(db: AsyncSession = Depends(get_db)):
    try:
        await db.execute(text("SELECT 1"))
        return {"status": "ready", "database": "connected"}
    except Exception:
        logger.exception("Readiness DB check failed")
        raise HTTPException(
            status_code=503,
            detail="Database unavailable",
        )
