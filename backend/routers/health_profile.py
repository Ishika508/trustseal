"""
Health Profile router.
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from database import get_db
from models.health_profile import HealthProfile
from models.user import User
from routers.auth import require_user

router = APIRouter()


class HealthProfileRequest(BaseModel):
    has_diabetes: bool = False
    has_high_bp: bool = False
    has_high_cholesterol: bool = False
    is_gluten_intolerant: bool = False
    is_lactose_intolerant: bool = False
    is_vegetarian: bool = False
    is_vegan: bool = False
    allergies: List[str] = []
    dietary_goal: Optional[str] = None
    age_group: Optional[str] = None


@router.post("")
def save_health_profile(
    request: HealthProfileRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_user)
):
    """Save or update user health profile."""
    profile = db.query(HealthProfile).filter(HealthProfile.user_id == current_user.id).first()

    if profile:
        # Update existing
        for key, val in request.dict().items():
            setattr(profile, key, val)
    else:
        # Create new
        profile = HealthProfile(user_id=current_user.id, **request.dict())
        db.add(profile)

    db.commit()
    db.refresh(profile)

    return {
        "success": True,
        "message": "Health profile saved!",
        "profile": {
            "has_diabetes": profile.has_diabetes,
            "has_high_bp": profile.has_high_bp,
            "has_high_cholesterol": profile.has_high_cholesterol,
            "is_gluten_intolerant": profile.is_gluten_intolerant,
            "is_lactose_intolerant": profile.is_lactose_intolerant,
            "is_vegetarian": profile.is_vegetarian,
            "is_vegan": profile.is_vegan,
            "allergies": profile.allergies or [],
            "dietary_goal": profile.dietary_goal,
            "age_group": profile.age_group,
        }
    }


@router.get("")
def get_health_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_user)
):
    """Get current user's health profile."""
    profile = db.query(HealthProfile).filter(HealthProfile.user_id == current_user.id).first()

    if not profile:
        return {"exists": False, "profile": None}

    return {
        "exists": True,
        "profile": {
            "has_diabetes": profile.has_diabetes,
            "has_high_bp": profile.has_high_bp,
            "has_high_cholesterol": profile.has_high_cholesterol,
            "is_gluten_intolerant": profile.is_gluten_intolerant,
            "is_lactose_intolerant": profile.is_lactose_intolerant,
            "is_vegetarian": profile.is_vegetarian,
            "is_vegan": profile.is_vegan,
            "allergies": profile.allergies or [],
            "dietary_goal": profile.dietary_goal,
            "age_group": profile.age_group,
        }
    }
