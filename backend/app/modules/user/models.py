import uuid
from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Index, String
from app.config.database import Base


class User(Base):
    __tablename__ = "User"
    __table_args__ = (Index("ix_user_branch", "branch"),)

    id = Column("_id", String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, nullable=False)
    login_id = Column(String, unique=True, nullable=False)
    email = Column(String, nullable=False)
    phone = Column(String, nullable=False)
    address = Column(String, nullable=True)
    password = Column(String, nullable=False)
    role = Column(String, nullable=False)
    branch = Column(String, ForeignKey("Branch._id"), nullable=True)
    department = Column(String, ForeignKey("Department._id"), nullable=True)
    shop = Column(String, ForeignKey("Shop._id"), nullable=True)
    active = Column(Boolean, default=True, nullable=False)
    deleted = Column(Boolean, default=False, nullable=False)
    deletedAt = Column(DateTime(timezone=True), nullable=True)
    createdAt = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updatedAt = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)
