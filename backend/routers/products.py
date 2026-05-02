"""
Products router.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models.product import Product

router = APIRouter()


@router.get("/{product_id}")
def get_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return {
        "id": product.id,
        "barcode": product.barcode,
        "name": product.name,
        "brand": product.brand,
        "category": product.category,
        "image_url": product.image_url,
        "ingredients": product.ingredients or [],
        "allergens": product.allergens or [],
        "nutrition_facts": product.nutrition_facts or {},
        "fssai_number": product.fssai_number,
        "expiry_date": product.expiry_date,
        "nutrition_grade": product.nutrition_grade,
        "trust_score": product.trust_score,
        "country_of_origin": product.country_of_origin,
    }


@router.get("/barcode/{barcode}")
def get_product_by_barcode(barcode: str, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.barcode == barcode).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"id": product.id, "name": product.name, "brand": product.brand}
