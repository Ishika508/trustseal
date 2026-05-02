"""
Fruit and Vegetable Freshness Detection using OpenCV.
Analyzes shape, color, surface damage, and ripeness indicators.
"""
import logging
import numpy as np
import cv2
from typing import Optional

logger = logging.getLogger(__name__)


def analyze_freshness(image_bytes: bytes, produce_type: str = "unknown") -> dict:
    """
    Analyze fruit/vegetable freshness from image.
    
    Args:
        image_bytes: Raw image bytes
        produce_type: Type of produce (watermelon, apple, banana, etc.)
    
    Returns:
        dict with freshness analysis results
    """
    try:
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if img is None:
            return _error_result("Could not decode image")

        # Resize for consistent analysis
        img = cv2.resize(img, (640, 480))
        hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)

        results = {
            "produce_type": produce_type,
            "color_analysis": _analyze_color(img, hsv, produce_type),
            "surface_analysis": _analyze_surface(img),
            "shape_analysis": _analyze_shape(img),
        }

        # Calculate overall freshness score
        score = _calculate_freshness_score(results, produce_type)
        results["freshness_score"] = score
        results["freshness_label"] = _score_to_label(score)
        results["recommendation"] = _get_recommendation(score, produce_type)
        results["ripeness"] = _estimate_ripeness(results, produce_type)

        return results

    except Exception as e:
        logger.error(f"Freshness analysis error: {e}")
        return _error_result(str(e))


def _analyze_color(img: np.ndarray, hsv: np.ndarray, produce_type: str) -> dict:
    """Analyze dominant colors and color distribution."""
    # Get dominant color in HSV
    h_mean = float(np.mean(hsv[:, :, 0]))
    s_mean = float(np.mean(hsv[:, :, 1]))
    v_mean = float(np.mean(hsv[:, :, 2]))

    # Detect brown/dark areas (rotting indicator)
    lower_brown = np.array([10, 50, 20])
    upper_brown = np.array([30, 200, 150])
    brown_mask = cv2.inRange(hsv, lower_brown, upper_brown)
    brown_ratio = float(np.sum(brown_mask > 0)) / (img.shape[0] * img.shape[1])

    # Detect very dark areas (bruising/damage)
    lower_dark = np.array([0, 0, 0])
    upper_dark = np.array([180, 255, 60])
    dark_mask = cv2.inRange(hsv, lower_dark, upper_dark)
    dark_ratio = float(np.sum(dark_mask > 0)) / (img.shape[0] * img.shape[1])

    return {
        "hue_mean": round(h_mean, 2),
        "saturation_mean": round(s_mean, 2),
        "brightness_mean": round(v_mean, 2),
        "brown_ratio": round(brown_ratio, 3),
        "dark_ratio": round(dark_ratio, 3),
        "color_uniformity": round(float(1 - np.std(hsv[:, :, 0]) / 90), 3)
    }


def _analyze_surface(img: np.ndarray) -> dict:
    """Analyze surface texture for damage, mold, wrinkles."""
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    # Edge detection to find texture irregularities
    edges = cv2.Canny(gray, 50, 150)
    edge_density = float(np.sum(edges > 0)) / (img.shape[0] * img.shape[1])

    # Detect spots/blemishes using blob detection
    blurred = cv2.GaussianBlur(gray, (11, 11), 0)
    diff = cv2.absdiff(gray, blurred)
    _, spots = cv2.threshold(diff, 20, 255, cv2.THRESH_BINARY)
    spot_ratio = float(np.sum(spots > 0)) / (img.shape[0] * img.shape[1])

    # Surface smoothness (lower Laplacian variance = smoother)
    laplacian_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())

    return {
        "edge_density": round(edge_density, 3),
        "spot_ratio": round(spot_ratio, 3),
        "surface_roughness": round(min(laplacian_var / 1000, 1.0), 3),
        "has_visible_damage": spot_ratio > 0.05 or edge_density > 0.3
    }


def _analyze_shape(img: np.ndarray) -> dict:
    """Analyze shape regularity."""
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    _, thresh = cv2.threshold(gray, 127, 255, cv2.THRESH_BINARY)

    contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    if not contours:
        return {"shape_regularity": 0.5, "has_deformity": False}

    largest = max(contours, key=cv2.contourArea)
    area = cv2.contourArea(largest)
    perimeter = cv2.arcLength(largest, True)

    if perimeter == 0:
        return {"shape_regularity": 0.5, "has_deformity": False}

    # Circularity: 1.0 = perfect circle
    circularity = float(4 * np.pi * area / (perimeter ** 2))

    # Convexity
    hull = cv2.convexHull(largest)
    hull_area = cv2.contourArea(hull)
    convexity = float(area / hull_area) if hull_area > 0 else 0

    return {
        "shape_regularity": round(min(circularity, 1.0), 3),
        "convexity": round(convexity, 3),
        "has_deformity": convexity < 0.7 or circularity < 0.3
    }


def _calculate_freshness_score(results: dict, produce_type: str) -> float:
    """Calculate overall freshness score 0-100."""
    score = 100.0

    color = results.get("color_analysis", {})
    surface = results.get("surface_analysis", {})
    shape = results.get("shape_analysis", {})

    # Penalize for brown/rotting color
    brown_ratio = color.get("brown_ratio", 0)
    score -= brown_ratio * 150  # Heavy penalty for brown areas

    # Penalize for dark/bruised areas
    dark_ratio = color.get("dark_ratio", 0)
    score -= dark_ratio * 80

    # Penalize for surface damage
    if surface.get("has_visible_damage"):
        score -= 20
    score -= surface.get("spot_ratio", 0) * 100

    # Penalize for deformity
    if shape.get("has_deformity"):
        score -= 10

    # Low saturation = less fresh
    saturation = color.get("saturation_mean", 128)
    if saturation < 80:
        score -= 15

    # Color uniformity bonus
    uniformity = color.get("color_uniformity", 0.5)
    score += uniformity * 10

    return round(max(0.0, min(100.0, score)), 1)


def _score_to_label(score: float) -> str:
    if score >= 80:
        return "Very Fresh"
    elif score >= 65:
        return "Fresh"
    elif score >= 45:
        return "Acceptable"
    elif score >= 25:
        return "Aging"
    else:
        return "Poor Quality"


def _estimate_ripeness(results: dict, produce_type: str) -> str:
    """Estimate ripeness stage."""
    color = results.get("color_analysis", {})
    hue = color.get("hue_mean", 60)
    saturation = color.get("saturation_mean", 128)
    brightness = color.get("brightness_mean", 128)

    produce_type_lower = produce_type.lower()

    if "banana" in produce_type_lower:
        if hue > 25 and saturation > 150:
            return "Ripe"
        elif hue > 20:
            return "Nearly Ripe"
        else:
            return "Unripe"
    elif "tomato" in produce_type_lower:
        if hue < 15 and saturation > 100:
            return "Ripe"
        elif hue < 25:
            return "Nearly Ripe"
        else:
            return "Unripe"
    elif "watermelon" in produce_type_lower:
        if saturation > 80 and brightness > 80:
            return "Likely Ripe"
        else:
            return "Ripeness Unclear"
    else:
        if saturation > 120 and brightness > 100:
            return "Appears Ripe"
        elif saturation > 80:
            return "Moderately Ripe"
        else:
            return "May Be Unripe"


def _get_recommendation(score: float, produce_type: str) -> str:
    if score >= 80:
        return f"Excellent quality! This {produce_type} looks very fresh and ready to eat."
    elif score >= 65:
        return f"Good quality. This {produce_type} is fresh and suitable for purchase."
    elif score >= 45:
        return f"Acceptable quality. Use this {produce_type} soon — it won't last much longer."
    elif score >= 25:
        return f"Aging produce. Only buy if heavily discounted and will be used immediately."
    else:
        return f"Poor quality. This {produce_type} shows signs of significant deterioration."


def _error_result(error: str) -> dict:
    return {
        "error": error,
        "freshness_score": 0,
        "freshness_label": "Unknown",
        "recommendation": "Could not analyze image.",
        "ripeness": "Unknown"
    }
