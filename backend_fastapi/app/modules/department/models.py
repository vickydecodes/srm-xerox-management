import uuid
from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, Index, String
from app.config.database import Base


class Department(Base):
    __tablename__ = "Department"
    __table_args__ = (Index("ix_department_branch", "branch"),)

    id = Column("_id", String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, unique=True, nullable=False)
    code = Column(String, nullable=False)
    branch = Column(String, nullable=True)
    outstandingCredit = Column(Float, default=0.0, nullable=False)
    creditBalance = Column(Float, default=0.0, nullable=False)
    active = Column(Boolean, default=True, nullable=False)
    deleted = Column(Boolean, default=False, nullable=False)
    deletedAt = Column(DateTime(timezone=True), nullable=True)
    createdAt = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updatedAt = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)
