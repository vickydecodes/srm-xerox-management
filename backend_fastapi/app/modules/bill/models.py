from datetime import datetime, timezone
import uuid
from sqlalchemy import Boolean, DateTime, Float, Index, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.config.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class Bill(Base):
    __tablename__ = "Bill"
    __table_args__ = (
        Index("ix_bill_deleted_created_at", "deleted", "createdAt"),
        Index("ix_bill_shop", "shop"),
        Index("ix_bill_branch", "branch"),
        Index("ix_bill_department_status", "department", "status"),
    )

    id: Mapped[str] = mapped_column("_id", String, primary_key=True, default=lambda: str(uuid.uuid4()))
    code: Mapped[str] = mapped_column(String, nullable=False)
    subtotal: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    discount: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    tax: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    total: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    paymentMethod: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, nullable=False, default="UNPAID")
    approvalStatus: Mapped[str] = mapped_column(String, nullable=False, default="approved")
    remarks: Mapped[str | None] = mapped_column(String, nullable=True)

    branch: Mapped[str | None] = mapped_column(String, nullable=True)
    department: Mapped[str | None] = mapped_column(String, nullable=True)
    shop: Mapped[str | None] = mapped_column(String, nullable=True)
    order: Mapped[str | None] = mapped_column(String, nullable=True)
    eventOrder: Mapped[str | None] = mapped_column(String, nullable=True)
    xeroxOrder: Mapped[str | None] = mapped_column(String, nullable=True)

    createdBy: Mapped[str] = mapped_column(String, nullable=False)
    approvedBy: Mapped[str | None] = mapped_column(String, nullable=True)
    approvedAt: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    deletedAt: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    createdAt: Mapped[datetime] = mapped_column(DateTime, default=_utcnow, nullable=False)
    updatedAt: Mapped[datetime] = mapped_column(DateTime, default=_utcnow, onupdate=_utcnow, nullable=False)


class BillItem(Base):
    __tablename__ = "BillItem"
    __table_args__ = (Index("ix_bill_item_bill", "bill"),)

    id: Mapped[str] = mapped_column("_id", String, primary_key=True, default=lambda: str(uuid.uuid4()))
    type: Mapped[str] = mapped_column(String, nullable=False)
    item: Mapped[str] = mapped_column(String, nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    price: Mapped[float] = mapped_column(Float, nullable=False)
    total: Mapped[float] = mapped_column(Float, nullable=False)
    bill: Mapped[str] = mapped_column(String, nullable=False)
