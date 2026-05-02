"""
Product lookup service.
Fetches product data from Open Food Facts and UPC Item DB.
"""
import os
import logging
import httpx
from typing import Optional

logger = logging.getLogger(__name__)

OFF_URL = os.getenv("OPEN_FOOD_FACTS_URL", "https://world.openfoodfacts.org/api/v2/product")
UPC_URL = os.getenv("UPC_ITEM_DB_URL", "https://api.upcitemdb.com/prod/trial/lookup")


async def lookup_barcode_off(barcode: str) -> Optional[dict]:
    """Look up product on Open Food Facts."""
    try:
        url = f"https://world.openfoodfacts.org/api/v2/product/{barcode}.json"
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(url)
            if resp.status_code != 200:
                return None
            data = resp.json()
            if data.get("status") != 1:
                return None
            product = data.get("product", {})
            return _normalize_off_product(product, barcode)
    except Exception as e:
        logger.warning(f"Open Food Facts lookup failed: {e}")
        return None


def _normalize_off_product(product: dict, barcode: str) -> dict:
    """Normalize Open Food Facts product data to our schema."""
    nutriments = product.get("nutriments", {})

    # Extract allergens
    allergens_raw = product.get("allergens_tags", [])
    allergens = [a.replace("en:", "") for a in allergens_raw]

    # Ingredients list
    ingredients_raw = product.get("ingredients", [])
    ingredients = [i.get("text", "") for i in ingredients_raw if i.get("text")]
    if not ingredients:
        ingredients_text = product.get("ingredients_text", "")
        if ingredients_text:
            import re
            ingredients = [x.strip() for x in re.split(r'[,;]', ingredients_text) if x.strip()]

    return {
        "barcode": barcode,
        "name": product.get("product_name") or product.get("product_name_en") or "Unknown Product",
        "brand": product.get("brands", "Unknown Brand"),
        "category": product.get("categories", ""),
        "image_url": product.get("image_front_url") or product.get("image_url", ""),
        "ingredients": ingredients[:50],
        "allergens": allergens,
        "nutrition_facts": {
            "energy": nutriments.get("energy-kcal_100g"),
            "protein": nutriments.get("proteins_100g"),
            "carbohydrates": nutriments.get("carbohydrates_100g"),
            "fat": nutriments.get("fat_100g"),
            "sugar": nutriments.get("sugars_100g"),
            "sodium": nutriments.get("sodium_100g"),
            "fiber": nutriments.get("fiber_100g"),
            "salt": nutriments.get("salt_100g"),
        },
        "nutrition_grade": product.get("nutrition_grades", "").upper() or None,
        "country_of_origin": product.get("countries", ""),
        "source": "open_food_facts"
    }


async def lookup_barcode(barcode: str) -> Optional[dict]:
    """
    Try multiple product databases.
    Returns first successful result.
    """
    # Try Open Food Facts first
    result = await lookup_barcode_off(barcode)
    if result:
        return result

    # Could add more fallbacks here (UPC Item DB, etc.)
    return None
