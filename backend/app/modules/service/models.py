import uuid
from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, String
from sqlalchemy.dialects.postgresql import JSONB
from app.config.database import Base


class Service(Base):
    __tablename__ = "Service"

    id = Column("_id", String, primary_key=True, default=lambda: str(uuid.uuid4()))
    code = Column(String, unique=True, nullable=False)
    name = Column(String, nullable=False)
    description = Column(String, nullable=True)
    unit = Column(String, nullable=False)
    price = Column(Float, default=0.0, nullable=False)
    materials = Column(JSONB, default=list, nullable=False)
    isWorkOrder = Column(Boolean, default=False, nullable=False)
    isCustomSize = Column(Boolean, default=False, nullable=False)
    sizes = Column(JSONB, default=list, nullable=False)
    active = Column(Boolean, default=True, nullable=False)
    deleted = Column(Boolean, default=False, nullable=False)
    deletedAt = Column(DateTime(timezone=True), nullable=True)
    createdAt = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updatedAt = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)
