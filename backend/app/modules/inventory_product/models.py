import uuid
from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, Index, String
from app.config.database import Base


class Inventory(Base):
    __tablename__ = "Inventory"

    id = Column("_id", String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, nullable=False)
    active = Column(Boolean, default=True, nullable=False)
    deleted = Column(Boolean, default=False, nullable=False)
    deletedAt = Column(DateTime(timezone=True), nullable=True)
    createdAt = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updatedAt = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)


class InventoryProduct(Base):
    __tablename__ = "InventoryProduct"
    __table_args__ = (Index("ix_inventory_product_inv_prod", "inventory", "product"),)

    id = Column("_id", String, primary_key=True, default=lambda: str(uuid.uuid4()))
    quantity = Column(Float, default=0.0, nullable=False)
    price = Column(Float, default=0.0, nullable=False)
    active = Column(Boolean, default=True, nullable=False)
    deleted = Column(Boolean, default=False, nullable=False)
    deletedAt = Column(DateTime(timezone=True), nullable=True)
    inventory = Column(String, nullable=False)
    product = Column(String, nullable=False)
    variant = Column(String, nullable=True)
    createdAt = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updatedAt = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)
