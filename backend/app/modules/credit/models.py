from datetime import datetime, timezone
import uuid
from sqlalchemy import DateTime, Float, JSON, String
from sqlalchemy.orm import Mapped, mapped_column

from app.config.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class CreditPayment(Base):
    __tablename__ = "CreditPayment"

    id: Mapped[str] = mapped_column("_id", String, primary_key=True, default=lambda: str(uuid.uuid4()))
    amount: Mapped[float] = mapped_column(Float, nullable=False)
    paymentMethod: Mapped[str] = mapped_column(String, nullable=False)
    otherPaymentMethod: Mapped[str | None] = mapped_column(String, nullable=True)
    date: Mapped[datetime] = mapped_column(DateTime, default=_utcnow, nullable=False)
    remarks: Mapped[str | None] = mapped_column(String, nullable=True)
    department: Mapped[str] = mapped_column(String, nullable=False)
    paidBy: Mapped[str] = mapped_column(String, nullable=False)
    bills: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    createdAt: Mapped[datetime] = mapped_column(DateTime, default=_utcnow, nullable=False)
    updatedAt: Mapped[datetime] = mapped_column(DateTime, default=_utcnow, onupdate=_utcnow, nullable=False)
