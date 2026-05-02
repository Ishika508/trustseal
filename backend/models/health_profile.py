"""Health Profile model."""
from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from database import Base


class HealthProfile(Base):
    __tablename__ = "health_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True)

    # Health conditions
    has_diabetes = Column(Boolean, default=False)
    has_high_bp = Column(Boolean, default=False)
    has_high_cholesterol = Column(Boolean, default=False)
    is_gluten_intolerant = Column(Boolean, default=False)
    is_lactose_intolerant = Column(Boolean, default=False)
    is_vegetarian = Column(Boolean, default=False)
    is_vegan = Column(Boolean, default=False)

    # Custom allergies (JSON list of strings)
    allergies = Column(JSON, default=list)

    # Dietary preferences
    dietary_goal = Column(String, nullable=True)  # weight_loss, muscle_gain, maintenance
    age_group = Column(String, nullable=True)  # child, adult, senior

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationship
    user = relationship("User", back_populates="health_profile")
