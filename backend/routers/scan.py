"""
Scan router - handles barcode scanning, OCR, and full product analysis.
"""
import os
import uuid
import logging
from typing import Optional
from fastapi import APIRouter, Depends, File, UploadFile, Form, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from database import get_db
from models.scan import ScanRecord
from models.product import Product
from models.user import User
from routers.auth import get_current_user
from services.barcode import scan_barcode_from_bytes
from services.product_lookup import lookup_barcode
from services.health_engine import calculate_health_score, calculate_trust_score
from ocr.pipeline import extract_text_combined, parse_product_text

router = APIRouter()
logger = logging.getLogger(__name__)

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "./uploads")


async def save_upload(file: UploadFile) -> tuple[str, bytes]:
    """Save uploaded file and return (path, bytes)."""
    contents = await file.read()
    filename = f"{uuid.uuid4().hex}_{file.filename}"
    filepath = os.path.join(UPLOAD_DIR, filename)
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    with open(filepath, "wb") as f:
        f.write(contents)
    return filepath, contents


def get_health_profile_dict(user: Optional[User]) -> Optional[dict]:
    """Extract health profile as dict from user object."""
    if not user or not user.health_profile:
        return None
    hp = user.health_profile
    return {
        "has_diabetes": hp.has_diabetes,
        "has_high_bp": hp.has_high_bp,
        "has_high_cholesterol": hp.has_high_cholesterol,
        "is_gluten_intolerant": hp.is_gluten_intolerant,
        "is_lactose_intolerant": hp.is_lactose_intolerant,
        "is_vegetarian": hp.is_vegetarian,
        "is_vegan": hp.is_vegan,
        "allergies": hp.allergies or [],
    }


@router.post("/barcode")
async def scan_barcode(
    image: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    """Scan barcode from image and return product info."""
    _, contents = await save_upload(image)

    barcode = scan_barcode_from_bytes(contents)
    if not barcode:
        raise HTTPException(status_code=422, detail="No barcode detected in image. Try the full scan instead.")

    product_data = await lookup_barcode(barcode)
    if not product_data:
        return {
            "barcode": barcode,
            "found": False,
            "message": "Barcode detected but product not found in database. Try full scan for OCR extraction."
        }

    return {"barcode": barcode, "found": True, "product": product_data}


@router.post("/ocr")
async def scan_ocr(
    image: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """Extract text from product image using OCR."""
    _, contents = await save_upload(image)

    try:
        raw_text = extract_text_combined(contents)
        parsed = parse_product_text(raw_text)
        return {
            "success": True,
            "raw_text": raw_text,
            "extracted": parsed
        }
    except Exception as e:
        logger.error(f"OCR error: {e}")
        raise HTTPException(status_code=500, detail=f"OCR processing failed: {str(e)}")


@router.post("/full")
async def full_scan(
    barcode_image: Optional[UploadFile] = File(None),
    back_image: Optional[UploadFile] = File(None),
    ingredients_image: Optional[UploadFile] = File(None),
    nutrition_image: Optional[UploadFile] = File(None),
    expiry_image: Optional[UploadFile] = File(None),
    barcode_value: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    """
    Full product analysis:
    1. Scan barcode (from image or provided value)
    2. Look up product in external databases
    3. Run OCR on all provided images
    4. Calculate trust score
    5. Calculate health score based on user profile
    6. Save scan record
    """
    ocr_combined = ""
    barcode = barcode_value

    # Step 1: Barcode detection
    if barcode_image and not barcode:
        _, contents = await save_upload(barcode_image)
        barcode = scan_barcode_from_bytes(contents)
        logger.info(f"Barcode detected: {barcode}")

    # Step 2: Product lookup
    product_data = {}
    if barcode:
        db_product = db.query(Product).filter(Product.barcode == barcode).first()
        if db_product:
            product_data = {
                "barcode": db_product.barcode,
                "name": db_product.name,
                "brand": db_product.brand,
                "category": db_product.category,
                "image_url": db_product.image_url,
                "ingredients": db_product.ingredients or [],
                "allergens": db_product.allergens or [],
                "nutrition_facts": db_product.nutrition_facts or {},
                "fssai_number": db_product.fssai_number,
                "expiry_date": db_product.expiry_date,
                "nutrition_grade": db_product.nutrition_grade,
            }
        else:
            fetched = await lookup_barcode(barcode)
            if fetched:
                product_data = fetched
                # Cache in DB
                new_product = Product(
                    barcode=barcode,
                    name=fetched.get("name"),
                    brand=fetched.get("brand"),
                    category=fetched.get("category"),
                    image_url=fetched.get("image_url"),
                    ingredients=fetched.get("ingredients", []),
                    allergens=fetched.get("allergens", []),
                    nutrition_facts=fetched.get("nutrition_facts", {}),
                    nutrition_grade=fetched.get("nutrition_grade"),
                    country_of_origin=fetched.get("country_of_origin"),
                )
                db.add(new_product)
                db.commit()

    # Step 3: OCR on all provided images
    ocr_results = {}
    for label, upload in [
        ("back", back_image),
        ("ingredients", ingredients_image),
        ("nutrition", nutrition_image),
        ("expiry", expiry_image),
    ]:
        if upload:
            _, contents = await save_upload(upload)
            text = extract_text_combined(contents)
            ocr_results[label] = text
            ocr_combined += f"\n{text}"

    # Parse combined OCR text
    ocr_parsed = parse_product_text(ocr_combined) if ocr_combined.strip() else {}

    # Merge OCR data into product_data
    if not product_data.get("ingredients") and ocr_parsed.get("ingredients"):
        product_data["ingredients"] = ocr_parsed["ingredients"]
    if not product_data.get("fssai_number") and ocr_parsed.get("fssai_number"):
        product_data["fssai_number"] = ocr_parsed["fssai_number"]
    if not product_data.get("expiry_date") and ocr_parsed.get("expiry_date"):
        product_data["expiry_date"] = ocr_parsed["expiry_date"]
    if ocr_parsed.get("nutrition_facts"):
        existing_nutrition = product_data.get("nutrition_facts", {})
        merged_nutrition = {**ocr_parsed["nutrition_facts"], **existing_nutrition}
        product_data["nutrition_facts"] = merged_nutrition

    # Step 4: Trust score
    trust_result = calculate_trust_score(product_data, ocr_parsed)

    # Step 5: Health score
    health_profile = get_health_profile_dict(current_user)
    health_result = calculate_health_score(product_data, health_profile)

    # Step 6: Save scan record
    scan_record = ScanRecord(
        user_id=current_user.id if current_user else None,
        scan_type="grocery",
        barcode=barcode,
        trust_score=trust_result["trust_score"],
        health_score=health_result["health_score"],
        is_suspicious=trust_result["is_suspicious"],
        is_expired=trust_result.get("is_expired", False),
        product_name=product_data.get("name"),
        brand=product_data.get("brand"),
        expiry_date=trust_result.get("expiry_date"),
        fssai_detected=trust_result["fssai_detected"],
        fssai_number=trust_result.get("fssai_number"),
        health_warnings=health_result["warnings"],
        health_positives=health_result["positives"],
        analysis_result={
            "product": product_data,
            "ocr": ocr_parsed,
            "trust": trust_result,
            "health": health_result,
        }
    )
    db.add(scan_record)
    db.commit()
    db.refresh(scan_record)

    return {
        "scan_id": scan_record.id,
        "barcode": barcode,
        "product": product_data,
        "ocr_extracted": ocr_parsed,
        "trust": trust_result,
        "health": health_result,
        "overall_score": round((trust_result["trust_score"] + health_result["health_score"]) / 2, 1),
    }
