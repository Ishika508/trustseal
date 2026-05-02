"""Scan Record model."""
from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, JSON, Float, Boolean
from sqlalchemy.orm import relationship
from database import Base


class ScanRecord(Base):
    __tablename__ = "scan_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=True)

    # Scan metadata
    scan_type = Column(String, default="grocery")  # grocery, fruit, vegetable
    barcode = Column(String, nullable=True)
    image_path = Column(String, nullable=True)

    # Results
    trust_score = Column(Float, default=0.0)
    health_score = Column(Float, default=0.0)
    is_suspicious = Column(Boolean, default=False)
    is_expired = Column(Boolean, default=False)

    # Extracted data snapshot
    product_name = Column(String, nullable=True)
    brand = Column(String, nullable=True)
    expiry_date = Column(String, nullable=True)
    fssai_detected = Column(Boolean, default=False)
    fssai_number = Column(String, nullable=True)

    # Health warnings for this user
    health_warnings = Column(JSON, default=list)
    health_positives = Column(JSON, default=list)

    # Full analysis result (JSON snapshot)
    analysis_result = Column(JSON, default=dict)

    scanned_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="scan_records")
    product = relationship("Product")
