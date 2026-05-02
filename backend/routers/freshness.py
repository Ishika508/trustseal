"""
Freshness analysis router.
"""
from typing import Optional
from fastapi import APIRouter, Depends, File, UploadFile, Form
from sqlalchemy.orm import Session

from database import get_db
from models.scan import ScanRecord
from models.user import User
from routers.auth import get_current_user
from services.freshness import analyze_freshness

router = APIRouter()


@router.post("/analyze")
async def analyze_produce(
    image: UploadFile = File(...),
    produce_type: str = Form("unknown"),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    """Analyze fruit or vegetable freshness from image."""
    contents = await image.read()
    result = analyze_freshness(contents, produce_type)

    # Save scan record
    record = ScanRecord(
        user_id=current_user.id if current_user else None,
        scan_type="produce",
        product_name=produce_type.capitalize(),
        trust_score=result.get("freshness_score", 0),
        health_score=result.get("freshness_score", 0),
        analysis_result=result
    )
    db.add(record)
    db.commit()

    return result
