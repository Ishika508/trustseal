"""
Health Recommendation Engine.
Analyzes product data against user health profile and generates personalized warnings/recommendations.
"""
import logging
from typing import Optional

logger = logging.getLogger(__name__)

# Ingredients to flag for each condition
DIABETES_INGREDIENTS = [
    "sugar", "corn syrup", "high fructose corn syrup", "glucose", "fructose",
    "dextrose", "sucrose", "maltose", "honey", "maple syrup", "molasses",
    "agave", "cane juice", "maltodextrin", "white flour", "refined flour"
]

HIGH_BP_INGREDIENTS = [
    "sodium", "salt", "monosodium glutamate", "msg", "sodium benzoate",
    "sodium nitrate", "sodium phosphate", "baking soda", "baking powder",
    "soy sauce", "worcestershire"
]

CHOLESTEROL_INGREDIENTS = [
    "palm oil", "coconut oil", "lard", "butter", "ghee", "cream",
    "trans fat", "partially hydrogenated", "hydrogenated oil",
    "saturated fat"
]

GLUTEN_INGREDIENTS = [
    "wheat", "barley", "rye", "malt", "oats", "semolina", "spelt",
    "triticale", "wheat starch", "wheat germ", "wheat bran", "flour"
]

LACTOSE_INGREDIENTS = [
    "milk", "lactose", "whey", "casein", "butter", "cream", "cheese",
    "yogurt", "dairy", "lactalbumin", "lactoglobulin", "ghee"
]

VEGAN_INGREDIENTS = [
    "milk", "eggs", "egg", "honey", "gelatin", "whey", "casein",
    "butter", "cream", "cheese", "dairy", "meat", "chicken", "beef",
    "pork", "fish", "shellfish", "anchovy", "lard"
]

VEGETARIAN_INGREDIENTS = [
    "meat", "chicken", "beef", "pork", "fish", "shellfish",
    "anchovy", "lard", "gelatin", "rennet"
]

# Suspicious additives
SUSPICIOUS_ADDITIVES = [
    "e102", "e110", "e122", "e124", "e129",  # artificial colors
    "e621", "msg", "monosodium glutamate",  # flavor enhancers
    "e211", "sodium benzoate",  # preservatives
    "e951", "aspartame",  # artificial sweeteners
    "e954", "saccharin",
    "tbhq", "bha", "bht",  # antioxidants
]


def check_ingredients_for_condition(
    ingredients: list[str],
    flagged_ingredients: list[str]
) -> list[str]:
    """Find matching ingredients from flagged list."""
    ingredients_lower = [i.lower() for i in ingredients]
    found = []
    for flagged in flagged_ingredients:
        for ingredient in ingredients_lower:
            if flagged in ingredient and flagged not in [f.lower() for f in found]:
                # Find the original casing
                for orig in ingredients:
                    if flagged in orig.lower():
                        found.append(orig)
                        break
                break
    return found[:5]  # Return up to 5 matches


def calculate_health_score(
    product_data: dict,
    health_profile: Optional[dict]
) -> dict:
    """
    Calculate personalized health score and generate warnings.
    
    Returns:
        {
            "health_score": float (0-100),
            "warnings": list[str],
            "positives": list[str],
            "recommendation": str
        }
    """
    if not health_profile:
        return {
            "health_score": 70.0,
            "warnings": [],
            "positives": [],
            "recommendation": "Complete your health profile for personalized analysis."
        }

    ingredients = product_data.get("ingredients", [])
    nutrition = product_data.get("nutrition_facts", {})
    allergens = product_data.get("allergens", [])

    warnings = []
    positives = []
    score = 100.0
    penalty = 0.0

    # --- Diabetes check ---
    if health_profile.get("has_diabetes"):
        sugar = nutrition.get("sugar", 0) or 0
        if sugar > 10:
            warnings.append(f"⚠️ High sugar content ({sugar}g per 100g) — not suitable for diabetes")
            penalty += 20
        elif sugar < 5:
            positives.append(f"✅ Low sugar ({sugar}g) — good for blood sugar control")

        flagged = check_ingredients_for_condition(ingredients, DIABETES_INGREDIENTS)
        if flagged:
            warnings.append(f"⚠️ Contains sugar sources: {', '.join(flagged[:3])}")
            penalty += 15

    # --- High BP check ---
    if health_profile.get("has_high_bp"):
        sodium = nutrition.get("sodium", 0) or 0
        if sodium > 600:
            warnings.append(f"⚠️ High sodium ({sodium}mg) — may raise blood pressure")
            penalty += 20
        elif sodium < 140:
            positives.append(f"✅ Low sodium ({sodium}mg) — heart-friendly")

        flagged = check_ingredients_for_condition(ingredients, HIGH_BP_INGREDIENTS)
        if flagged:
            warnings.append(f"⚠️ Contains high-sodium ingredients: {', '.join(flagged[:3])}")
            penalty += 10

    # --- Cholesterol check ---
    if health_profile.get("has_high_cholesterol"):
        fat = nutrition.get("fat", 0) or 0
        if fat > 17.5:
            warnings.append(f"⚠️ High fat content ({fat}g) — may affect cholesterol")
            penalty += 15

        flagged = check_ingredients_for_condition(ingredients, CHOLESTEROL_INGREDIENTS)
        if flagged:
            warnings.append(f"⚠️ Contains saturated fats: {', '.join(flagged[:3])}")
            penalty += 10

    # --- Gluten intolerance ---
    if health_profile.get("is_gluten_intolerant"):
        flagged = check_ingredients_for_condition(ingredients, GLUTEN_INGREDIENTS)
        gluten_allergens = [a for a in allergens if "gluten" in a.lower() or "wheat" in a.lower()]
        if flagged or gluten_allergens:
            warnings.append(f"🚨 Contains gluten — NOT safe for gluten intolerance!")
            penalty += 30
        else:
            positives.append("✅ No gluten detected in ingredients")

    # --- Lactose intolerance ---
    if health_profile.get("is_lactose_intolerant"):
        flagged = check_ingredients_for_condition(ingredients, LACTOSE_INGREDIENTS)
        dairy_allergens = [a for a in allergens if "milk" in a.lower() or "dairy" in a.lower()]
        if flagged or dairy_allergens:
            warnings.append(f"🚨 Contains dairy/lactose — may cause discomfort!")
            penalty += 25
        else:
            positives.append("✅ No dairy/lactose detected")

    # --- Vegan check ---
    if health_profile.get("is_vegan"):
        flagged = check_ingredients_for_condition(ingredients, VEGAN_INGREDIENTS)
        if flagged:
            warnings.append(f"🚨 Not vegan: contains {', '.join(flagged[:3])}")
            penalty += 30
        else:
            positives.append("✅ Appears suitable for vegan diet")

    # --- Vegetarian check (if vegan, this is already covered) ---
    elif health_profile.get("is_vegetarian"):
        flagged = check_ingredients_for_condition(ingredients, VEGETARIAN_INGREDIENTS)
        if flagged:
            warnings.append(f"🚨 Not vegetarian: contains {', '.join(flagged[:3])}")
            penalty += 30
        else:
            positives.append("✅ Appears suitable for vegetarian diet")

    # --- Custom allergies ---
    custom_allergies = health_profile.get("allergies", []) or []
    for allergy in custom_allergies:
        allergy_lower = allergy.lower()
        found_allergen = any(allergy_lower in a.lower() for a in allergens)
        found_ingredient = any(allergy_lower in i.lower() for i in ingredients)
        if found_allergen or found_ingredient:
            warnings.append(f"🚨 Contains {allergy} — matches your allergy profile!")
            penalty += 25

    # --- Nutrition positives ---
    protein = nutrition.get("protein", 0) or 0
    fiber = nutrition.get("fiber", 0) or 0
    if protein > 10:
        positives.append(f"✅ Good protein source ({protein}g per 100g)")
    if fiber > 3:
        positives.append(f"✅ Good fiber content ({fiber}g)")

    # --- Suspicious additives ---
    flagged_additives = check_ingredients_for_condition(ingredients, SUSPICIOUS_ADDITIVES)
    if flagged_additives:
        warnings.append(f"⚠️ Contains additives to watch: {', '.join(flagged_additives[:3])}")
        penalty += 5

    # Calculate final score
    score = max(0.0, min(100.0, score - penalty))

    # Determine recommendation
    if score >= 80:
        recommendation = "Great choice! This product fits well with your health profile."
    elif score >= 60:
        recommendation = "Acceptable in moderation. Review the warnings above."
    elif score >= 40:
        recommendation = "Use caution. Several concerns found for your health profile."
    else:
        recommendation = "Not recommended for your health profile. Consider alternatives."

    return {
        "health_score": round(score, 1),
        "warnings": warnings,
        "positives": positives,
        "recommendation": recommendation
    }


def calculate_trust_score(product_data: dict, ocr_data: dict) -> dict:
    """
    Calculate product authenticity/trust score.
    
    Checks:
    - FSSAI number presence
    - Expiry date presence
    - Brand consistency
    - Label quality indicators
    - Suspicious patterns
    """
    score = 100.0
    flags = []
    trust_indicators = []

    # FSSAI check
    fssai = ocr_data.get("fssai_number") or product_data.get("fssai_number")
    if fssai:
        trust_indicators.append(f"✅ FSSAI number detected: {fssai}")
    else:
        flags.append("⚠️ FSSAI number not found — required for Indian products")
        score -= 20

    # Expiry date check
    expiry = ocr_data.get("expiry_date") or product_data.get("expiry_date")
    if expiry:
        trust_indicators.append(f"✅ Expiry date found: {expiry}")
        # Check if expired
        is_expired = _check_if_expired(expiry)
        if is_expired:
            flags.append("🚨 Product appears to be EXPIRED!")
            score -= 40
    else:
        flags.append("⚠️ Expiry date not detected — verify physically")
        score -= 10

    # Product name check
    name = product_data.get("name", "")
    if name and name != "Unknown Product":
        trust_indicators.append(f"✅ Product identified: {name}")
    else:
        flags.append("⚠️ Product name unclear")
        score -= 10

    # Brand check
    brand = product_data.get("brand", "")
    if brand and brand != "Unknown Brand":
        trust_indicators.append(f"✅ Brand identified: {brand}")
    else:
        flags.append("⚠️ Brand not clearly identified")
        score -= 5

    # Ingredients check
    ingredients = product_data.get("ingredients", [])
    if ingredients:
        trust_indicators.append(f"✅ {len(ingredients)} ingredients extracted")
    else:
        flags.append("⚠️ Ingredients list not extracted")
        score -= 10

    score = max(0.0, min(100.0, score))

    return {
        "trust_score": round(score, 1),
        "is_suspicious": score < 50,
        "is_expired": _check_if_expired(expiry) if expiry else False,
        "fssai_detected": bool(fssai),
        "fssai_number": fssai,
        "expiry_date": expiry,
        "trust_flags": flags,
        "trust_indicators": trust_indicators
    }


def _check_if_expired(expiry_str: str) -> bool:
    """Try to parse expiry date and check if past."""
    if not expiry_str:
        return False
    try:
        from dateutil import parser as dateparser
        from datetime import datetime
        exp_date = dateparser.parse(expiry_str, dayfirst=True)
        if exp_date and exp_date < datetime.now():
            return True
    except Exception:
        pass
    return False
