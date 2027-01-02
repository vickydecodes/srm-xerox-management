import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Float, String
from app.config.database import Base


class Setting(Base):
    __tablename__ = "Setting"

    id = Column("_id", String, primary_key=True, default=lambda: str(uuid.uuid4()))
    shop = Column(String, unique=True, nullable=True)
    srmCollegeEmail = Column(String, default="srmxerox@srmist.edu.in", nullable=False)
    pdfTitle = Column(String, default="THE REPROGRAPHICS CENTRE", nullable=False)
    pdfPaperSize = Column(String, default="A5 Landscape", nullable=False)
    pdfMargin = Column(Float, default=30.0, nullable=False)
    pdfLogoSize = Column(Float, default=45.0, nullable=False)
    pdfCustomWidth = Column(Float, default=80.0, nullable=True)
    pdfCustomHeight = Column(Float, default=200.0, nullable=True)
    createdAt = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updatedAt = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)
