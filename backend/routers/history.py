"""
Scan History router.
"""
from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from database import get_db
from models.scan import ScanRecord
from models.user import User
from routers.auth import require_user

router = APIRouter()


@router.get("")
def get_history(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    scan_type: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_user)
):
    """Get paginated scan history for current user."""
    query = db.query(ScanRecord).filter(ScanRecord.user_id == current_user.id)

    if scan_type:
        query = query.filter(ScanRecord.scan_type == scan_type)

    total = query.count()
    records = (
        query.order_by(ScanRecord.scanned_at.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    return {
        "total": total,
        "page": page,
        "limit": limit,
        "pages": (total + limit - 1) // limit,
        "records": [
            {
                "id": r.id,
                "scan_type": r.scan_type,
                "barcode": r.barcode,
                "product_name": r.product_name,
                "brand": r.brand,
                "trust_score": r.trust_score,
                "health_score": r.health_score,
                "is_suspicious": r.is_suspicious,
                "is_expired": r.is_expired,
                "fssai_detected": r.fssai_detected,
                "health_warnings": r.health_warnings or [],
                "scanned_at": r.scanned_at.isoformat(),
            }
            for r in records
        ]
    }


@router.get("/stats")
def get_history_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_user)
):
    """Get scan history analytics."""
    records = db.query(ScanRecord).filter(ScanRecord.user_id == current_user.id).all()

    if not records:
        return {"total_scans": 0}

    total = len(records)
    avg_trust = sum(r.trust_score for r in records) / total
    avg_health = sum(r.health_score for r in records) / total
    suspicious_count = sum(1 for r in records if r.is_suspicious)
    expired_count = sum(1 for r in records if r.is_expired)
    fssai_detected = sum(1 for r in records if r.fssai_detected)

    return {
        "total_scans": total,
        "avg_trust_score": round(avg_trust, 1),
        "avg_health_score": round(avg_health, 1),
        "suspicious_count": suspicious_count,
        "expired_count": expired_count,
        "fssai_detected_count": fssai_detected,
        "fssai_missing_count": total - fssai_detected,
    }


@router.get("/{scan_id}")
def get_scan_detail(
    scan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_user)
):
    """Get full details of a specific scan."""
    record = db.query(ScanRecord).filter(
        ScanRecord.id == scan_id,
        ScanRecord.user_id == current_user.id
    ).first()

    if not record:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Scan record not found")

    return {
        "id": record.id,
        "scan_type": record.scan_type,
        "barcode": record.barcode,
        "product_name": record.product_name,
        "brand": record.brand,
        "trust_score": record.trust_score,
        "health_score": record.health_score,
        "is_suspicious": record.is_suspicious,
        "is_expired": record.is_expired,
        "fssai_detected": record.fssai_detected,
        "fssai_number": record.fssai_number,
        "expiry_date": record.expiry_date,
        "health_warnings": record.health_warnings or [],
        "health_positives": record.health_positives or [],
        "analysis_result": record.analysis_result or {},
        "scanned_at": record.scanned_at.isoformat(),
    }


@router.delete("/{scan_id}")
def delete_scan(
    scan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_user)
):
    """Delete a scan record."""
    record = db.query(ScanRecord).filter(
        ScanRecord.id == scan_id,
        ScanRecord.user_id == current_user.id
    ).first()
    if not record:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Scan record not found")
    db.delete(record)
    db.commit()
    return {"success": True}
