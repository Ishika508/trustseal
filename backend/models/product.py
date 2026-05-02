"""Product model - cached product data."""
from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime, JSON, Float
from database import Base


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    barcode = Column(String, unique=True, index=True, nullable=True)

    # Basic info
    name = Column(String, nullable=True)
    brand = Column(String, nullable=True)
    category = Column(String, nullable=True)
    image_url = Column(String, nullable=True)

    # Extracted data
    ingredients = Column(JSON, default=list)  # List of ingredient strings
    nutrition_facts = Column(JSON, default=dict)  # Dict of nutrition key-value
    allergens = Column(JSON, default=list)

    # Verification data
    fssai_number = Column(String, nullable=True)
    expiry_date = Column(String, nullable=True)
    manufacture_date = Column(String, nullable=True)
    country_of_origin = Column(String, nullable=True)

    # Scores
    trust_score = Column(Float, default=0.0)
    nutrition_grade = Column(String, nullable=True)  # A/B/C/D/E

    # Raw OCR text (for re-processing)
    raw_ocr_text = Column(String, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
