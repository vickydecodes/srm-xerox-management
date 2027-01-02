from datetime import datetime, timezone
import uuid
from sqlalchemy import Boolean, DateTime, Float, Index, JSON, String
from sqlalchemy.orm import Mapped, mapped_column

from app.config.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class Order(Base):
    __tablename__ = "Order"
    __table_args__ = (
        Index("ix_order_deleted_created_at", "deleted", "createdAt"),
        Index("ix_order_branch_status", "branch", "status"),
        Index("ix_order_department", "department"),
    )

    _id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    code: Mapped[str | None] = mapped_column(String, nullable=True)
    orderType: Mapped[str] = mapped_column(String, nullable=False)
    department: Mapped[str] = mapped_column(String, nullable=False)
    branch: Mapped[str] = mapped_column(String, nullable=False)
    shop: Mapped[str | None] = mapped_column(String, nullable=True)
    createdBy: Mapped[str] = mapped_column(String, nullable=False)
    bill: Mapped[str | None] = mapped_column(String, nullable=True)

    purpose: Mapped[str | None] = mapped_column(String, nullable=True)
    eventName: Mapped[str | None] = mapped_column(String, nullable=True)
    eventDate: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    approvedReferralNumber: Mapped[str | None] = mapped_column(String, nullable=True)
    approvedDate: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    attachmentEmail: Mapped[str | None] = mapped_column(String, nullable=True)
    managementAmount: Mapped[float | None] = mapped_column(Float, nullable=True)
    sponsors: Mapped[list | None] = mapped_column(JSON, nullable=True)

    self_supports: Mapped[list] = mapped_column(JSON, default=list)
    items: Mapped[list] = mapped_column(JSON, default=list)
    proofs: Mapped[list] = mapped_column(JSON, default=list)

    status: Mapped[str] = mapped_column(String, default="draft", nullable=False)
    branchAdminApproval: Mapped[dict] = mapped_column(JSON, default=lambda: {"status": "pending"})
    superAdminApproval: Mapped[dict] = mapped_column(JSON, default=lambda: {"status": "pending"})
    approvalHistory: Mapped[list] = mapped_column(JSON, default=list)

    deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    deletedAt: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    createdAt: Mapped[datetime] = mapped_column(DateTime, default=_utcnow, nullable=False)
    updatedAt: Mapped[datetime] = mapped_column(DateTime, default=_utcnow, onupdate=_utcnow, nullable=False)


class EventOrder(Base):
    __tablename__ = "EventOrder"

    _id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    code: Mapped[str | None] = mapped_column(String, nullable=True)
    department: Mapped[str] = mapped_column(String, nullable=False)
    branch: Mapped[str] = mapped_column(String, nullable=False)
    shop: Mapped[str | None] = mapped_column(String, nullable=True)
    createdBy: Mapped[str] = mapped_column(String, nullable=False)
    bill: Mapped[str | None] = mapped_column(String, nullable=True)

    purpose: Mapped[str | None] = mapped_column(String, nullable=True)
    eventName: Mapped[str] = mapped_column(String, nullable=False)
    eventDate: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    approvedReferralNumber: Mapped[str] = mapped_column(String, nullable=False)
    approvedDate: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    attachmentEmail: Mapped[str | None] = mapped_column(String, nullable=True)
    managementAmount: Mapped[float | None] = mapped_column(Float, nullable=True)

    self_supports: Mapped[list] = mapped_column(JSON, default=list)
    items: Mapped[list] = mapped_column(JSON, default=list)
    proofs: Mapped[list] = mapped_column(JSON, default=list)

    status: Mapped[str] = mapped_column(String, default="draft", nullable=False)
    branchAdminApproval: Mapped[dict] = mapped_column(JSON, default=lambda: {"status": "pending"})
    superAdminApproval: Mapped[dict] = mapped_column(JSON, default=lambda: {"status": "pending"})
    approvalHistory: Mapped[list] = mapped_column(JSON, default=list)

    deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    deletedAt: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    createdAt: Mapped[datetime] = mapped_column(DateTime, default=_utcnow, nullable=False)
    updatedAt: Mapped[datetime] = mapped_column(DateTime, default=_utcnow, onupdate=_utcnow, nullable=False)


class XeroxOrder(Base):
    __tablename__ = "XeroxOrder"

    _id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    code: Mapped[str | None] = mapped_column(String, nullable=True)
    department: Mapped[str] = mapped_column(String, nullable=False)
    branch: Mapped[str] = mapped_column(String, nullable=False)
    shop: Mapped[str | None] = mapped_column(String, nullable=True)
    createdBy: Mapped[str] = mapped_column(String, nullable=False)
    bill: Mapped[str | None] = mapped_column(String, nullable=True)

    purpose: Mapped[str | None] = mapped_column(String, nullable=True)
    attachmentEmail: Mapped[str | None] = mapped_column(String, nullable=True)
    managementAmount: Mapped[float | None] = mapped_column(Float, nullable=True)

    self_supports: Mapped[list] = mapped_column(JSON, default=list)
    items: Mapped[list] = mapped_column(JSON, default=list)
    proofs: Mapped[list] = mapped_column(JSON, default=list)

    status: Mapped[str] = mapped_column(String, default="draft", nullable=False)
    branchAdminApproval: Mapped[dict] = mapped_column(JSON, default=lambda: {"status": "pending"})
    superAdminApproval: Mapped[dict] = mapped_column(JSON, default=lambda: {"status": "pending"})
    approvalHistory: Mapped[list] = mapped_column(JSON, default=list)

    deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    deletedAt: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    createdAt: Mapped[datetime] = mapped_column(DateTime, default=_utcnow, nullable=False)
    updatedAt: Mapped[datetime] = mapped_column(DateTime, default=_utcnow, onupdate=_utcnow, nullable=False)
