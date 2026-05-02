"""
TrustSeal OCR Pipeline
Handles text extraction from product images using EasyOCR + Tesseract.
"""
import re
import os
import logging
import numpy as np
from PIL import Image
import cv2
from typing import Optional

logger = logging.getLogger(__name__)

# --- EasyOCR (lazy loaded to avoid slow startup) ---
_easyocr_reader = None

MIN_EASYOCR_CONFIDENCE = float(os.getenv("MIN_EASYOCR_CONFIDENCE", "0.40"))
MIN_TESSERACT_CONFIDENCE = float(os.getenv("MIN_TESSERACT_CONFIDENCE", "35"))

def get_easyocr_reader():
    """Lazy-load EasyOCR reader."""
    global _easyocr_reader
    if _easyocr_reader is None:
        try:
            import easyocr
            use_gpu = os.getenv("EASYOCR_GPU", "false").lower() == "true"
            _easyocr_reader = easyocr.Reader(['en'], gpu=use_gpu)
            logger.info("EasyOCR reader initialized.")
        except Exception as e:
            logger.warning(f"EasyOCR not available: {e}")
    return _easyocr_reader


def _decode_and_resize_image(image_bytes: bytes) -> np.ndarray:
    """Decode image bytes and upscale small inputs for OCR stability."""
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if img is None:
        raise ValueError("Could not decode image")

    h, w = img.shape[:2]
    if w < 1200:
        scale = 1200 / max(w, 1)
        img = cv2.resize(img, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_CUBIC)

    return img


def _build_preprocess_variants(image_bytes: bytes) -> dict[str, np.ndarray]:
    """Create multiple preprocessing variants and let OCR confidence choose the best."""
    img = _decode_and_resize_image(image_bytes)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    denoised = cv2.fastNlMeansDenoising(gray, h=8)
    adaptive = cv2.adaptiveThreshold(
        denoised,
        255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY,
        31,
        11,
    )

    _, otsu = cv2.threshold(denoised, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)

    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(gray)
    _, clahe_otsu = cv2.threshold(clahe, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)

    sharpen_kernel = np.array([[0, -1, 0], [-1, 5, -1], [0, -1, 0]])
    sharpened = cv2.filter2D(denoised, -1, sharpen_kernel)

    return {
        "adaptive": adaptive,
        "otsu": otsu,
        "clahe_otsu": clahe_otsu,
        "sharpened": sharpened,
    }


def preprocess_image(image_bytes: bytes) -> np.ndarray:
    """Preprocess image for better OCR accuracy."""
    return _build_preprocess_variants(image_bytes)["adaptive"]


def _clean_ocr_line(text: str) -> str:
    """Normalize OCR line while preserving useful punctuation for labels."""
    text = text.replace("\u2013", "-").replace("\u2014", "-")
    text = re.sub(r"\s+", " ", text).strip()
    return text


def _line_quality(text: str) -> float:
    """Heuristic line quality score in [0, 1]. Higher means more plausible OCR text."""
    if not text:
        return 0.0

    total = len(text)
    alpha = sum(ch.isalpha() for ch in text)
    alnum = sum(ch.isalnum() for ch in text)
    symbols = sum(not (ch.isalnum() or ch.isspace() or ch in "-/%().,:+") for ch in text)

    if alpha < 2 or alnum < 3:
        return 0.0
    if symbols / max(total, 1) > 0.25:
        return 0.0

    return min(1.0, (alpha / total) * 1.15)


def _collect_unique_quality_lines(lines: list[str]) -> list[str]:
    """Deduplicate and keep only plausible OCR lines."""
    seen: set[str] = set()
    cleaned: list[str] = []
    for raw in lines:
        line = _clean_ocr_line(raw)
        if not line:
            continue
        if _line_quality(line) < 0.30:
            continue
        key = re.sub(r"[^a-z0-9]+", "", line.lower())
        if len(key) < 3 or key in seen:
            continue
        seen.add(key)
        cleaned.append(line)
    return cleaned


def _normalize_tesseract_cmd(pytesseract_module) -> None:
    """Normalize Tesseract executable path, including nested Windows install layouts."""
    tesseract_cmd = os.getenv("TESSERACT_CMD")
    if not tesseract_cmd:
        return

    candidate = tesseract_cmd.strip().strip('"')
    if os.path.isdir(candidate):
        nested = os.path.join(candidate, "tesseract.exe")
        if os.path.isfile(nested):
            candidate = nested

    if os.path.isfile(candidate):
        pytesseract_module.pytesseract.tesseract_cmd = candidate


def _extract_text_tesseract_with_score(image_bytes: bytes) -> tuple[str, float]:
    """Run Tesseract on multiple variants and return best text + confidence score."""
    try:
        import pytesseract
        from pytesseract import Output

        _normalize_tesseract_cmd(pytesseract)

        best_text = ""
        best_score = -1.0
        base_config = "--oem 3"

        for processed in _build_preprocess_variants(image_bytes).values():
            pil_img = Image.fromarray(processed)

            # Evaluate two segmentation modes and keep the best one.
            for psm in (6, 11):
                config = f"{base_config} --psm {psm}"
                data = pytesseract.image_to_data(pil_img, config=config, lang="eng", output_type=Output.DICT)

                lines: list[str] = []
                conf_values: list[float] = []
                for txt, conf in zip(data.get("text", []), data.get("conf", [])):
                    line = _clean_ocr_line(txt or "")
                    if not line:
                        continue
                    try:
                        conf_f = float(conf)
                    except Exception:
                        continue
                    if conf_f < MIN_TESSERACT_CONFIDENCE:
                        continue
                    if _line_quality(line) < 0.30:
                        continue
                    lines.append(line)
                    conf_values.append(conf_f)

                unique_lines = _collect_unique_quality_lines(lines)
                if not unique_lines:
                    continue

                mean_conf = sum(conf_values) / max(len(conf_values), 1)
                quality_boost = sum(_line_quality(x) for x in unique_lines) / len(unique_lines)
                score = (mean_conf / 100.0) * 0.75 + quality_boost * 0.25

                if score > best_score:
                    best_score = score
                    best_text = "\n".join(unique_lines)

        return best_text.strip(), max(best_score, 0.0)
    except Exception as e:
        logger.warning(f"Tesseract OCR failed: {e}")
        return "", 0.0


def _extract_text_easyocr_with_score(image_bytes: bytes) -> tuple[str, float]:
    """Run EasyOCR and return text with confidence-gated filtering."""
    try:
        reader = get_easyocr_reader()
        if reader is None:
            return "", 0.0

        img = _decode_and_resize_image(image_bytes)
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

        best_lines: list[str] = []
        best_score = -1.0

        for candidate_img in (img, gray):
            results = reader.readtext(candidate_img, detail=1, paragraph=False)
            lines: list[str] = []
            conf_values: list[float] = []
            for row in results:
                if len(row) < 3:
                    continue
                text = _clean_ocr_line(str(row[1]))
                conf = float(row[2])
                if conf < MIN_EASYOCR_CONFIDENCE:
                    continue
                if _line_quality(text) < 0.30:
                    continue
                lines.append(text)
                conf_values.append(conf)

            unique_lines = _collect_unique_quality_lines(lines)
            if not unique_lines:
                continue

            mean_conf = sum(conf_values) / max(len(conf_values), 1)
            quality_boost = sum(_line_quality(x) for x in unique_lines) / len(unique_lines)
            score = mean_conf * 0.75 + quality_boost * 0.25

            if score > best_score:
                best_score = score
                best_lines = unique_lines

        return "\n".join(best_lines).strip(), max(best_score, 0.0)
    except Exception as e:
        logger.warning(f"EasyOCR failed: {e}")
        return "", 0.0


def extract_text_tesseract(image_bytes: bytes) -> str:
    """Extract text using Tesseract OCR."""
    text, _ = _extract_text_tesseract_with_score(image_bytes)
    return text


def extract_text_easyocr(image_bytes: bytes) -> str:
    """Extract text using EasyOCR."""
    text, _ = _extract_text_easyocr_with_score(image_bytes)
    return text


def extract_text_combined(image_bytes: bytes) -> str:
    """
    Run both OCR engines and combine results.
    Returns the longer/better result.
    """
    tesseract_text, tesseract_score = _extract_text_tesseract_with_score(image_bytes)
    easyocr_text, easyocr_score = _extract_text_easyocr_with_score(image_bytes)

    if easyocr_score > tesseract_score:
        primary, primary_score = easyocr_text, easyocr_score
        secondary, secondary_score = tesseract_text, tesseract_score
    else:
        primary, primary_score = tesseract_text, tesseract_score
        secondary, secondary_score = easyocr_text, easyocr_score

    primary_lines = _collect_unique_quality_lines(primary.split("\n"))
    secondary_lines = _collect_unique_quality_lines(secondary.split("\n"))
    merged = list(primary_lines)

    # Only blend secondary lines if primary confidence is low.
    if primary_score < 0.65 and secondary_score > 0.35:
        seen = {re.sub(r"[^a-z0-9]+", "", x.lower()) for x in primary_lines}
        for line in secondary_lines:
            key = re.sub(r"[^a-z0-9]+", "", line.lower())
            if key and key not in seen:
                merged.append(line)
                seen.add(key)

    return "\n".join(merged).strip()


# ---- Extraction Patterns ----

FSSAI_PATTERN = re.compile(
    r'(?:FSSAI|FSSAI No|Lic\.?\s*No|License\s*No)[.:\s]*([0-9]{14})',
    re.IGNORECASE
)

EXPIRY_PATTERNS = [
    re.compile(r'(?:Exp|Best Before|BB|Use By|Expiry)[.:\s]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})', re.IGNORECASE),
    re.compile(r'(?:Exp|Best Before|BB|Use By|Expiry)[.:\s]*(\d{1,2}\s+\w{3,9}\s+\d{2,4})', re.IGNORECASE),
    re.compile(r'(?:Exp|Best Before|BB)[.:\s]*(\w{3,9}[\/\-\s]\d{2,4})', re.IGNORECASE),
]

MFG_PATTERNS = [
    re.compile(r'(?:Mfg|Mfd|Manufactured)[.:\s]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})', re.IGNORECASE),
    re.compile(r'(?:Mfg|Mfd)[.:\s]*(\w{3,9}[\/\-\s]\d{2,4})', re.IGNORECASE),
]

INGREDIENTS_PATTERN = re.compile(
    r'(?:Ingredients|INGREDIENTS)[:\s]+(.*?)(?:\.|Net|Nutrition|Contains|$)',
    re.IGNORECASE | re.DOTALL
)

NUTRITION_PATTERNS = {
    "energy": re.compile(r'Energy[:\s]*([\d.]+)\s*(?:kcal|kJ|Cal)', re.IGNORECASE),
    "protein": re.compile(r'Protein[:\s]*([\d.]+)\s*g', re.IGNORECASE),
    "carbohydrates": re.compile(r'(?:Carbohydrates?|Total Carb)[:\s]*([\d.]+)\s*g', re.IGNORECASE),
    "fat": re.compile(r'(?:Total )?Fat[:\s]*([\d.]+)\s*g', re.IGNORECASE),
    "sugar": re.compile(r'(?:Sugar|Sugars)[:\s]*([\d.]+)\s*g', re.IGNORECASE),
    "sodium": re.compile(r'Sodium[:\s]*([\d.]+)\s*mg', re.IGNORECASE),
    "fiber": re.compile(r'(?:Dietary )?Fiber[:\s]*([\d.]+)\s*g', re.IGNORECASE),
}

BARCODE_LIKE = re.compile(r'\b(\d{8,14})\b')


def extract_fssai(text: str) -> Optional[str]:
    """Extract FSSAI license number from OCR text."""
    match = FSSAI_PATTERN.search(text)
    if match:
        return match.group(1)
    # Fallback: look for standalone 14-digit number
    for m in BARCODE_LIKE.finditer(text):
        if len(m.group(1)) == 14:
            return m.group(1)
    return None


def extract_expiry_date(text: str) -> Optional[str]:
    """Extract expiry/best-before date from OCR text."""
    for pattern in EXPIRY_PATTERNS:
        match = pattern.search(text)
        if match:
            return match.group(1).strip()
    return None


def extract_manufacture_date(text: str) -> Optional[str]:
    """Extract manufacture date from OCR text."""
    for pattern in MFG_PATTERNS:
        match = pattern.search(text)
        if match:
            return match.group(1).strip()
    return None


def extract_ingredients(text: str) -> list[str]:
    """Extract ingredient list from OCR text."""
    match = INGREDIENTS_PATTERN.search(text)
    if not match:
        return []

    raw = match.group(1).strip()
    # Split by comma or semicolon
    parts = re.split(r'[,;]', raw)
    # Clean each part
    ingredients = []
    for p in parts:
        p = p.strip().strip('.')
        if not p or len(p) < 2:
            continue
        # Drop garbage-like OCR fragments to reduce false positives.
        if _line_quality(p) < 0.25:
            continue
        if re.search(r'\b(?:date|time|consultant|doctor|mobile|address|emergency)\b', p, re.IGNORECASE):
            continue
        if len(re.findall(r'[A-Za-z]', p)) < 2:
            continue
        if len(re.findall(r'\d', p)) > len(p) * 0.4:
            continue
        if p and len(p) > 1:
            ingredients.append(p)
    return ingredients[:50]  # Cap at 50 ingredients


def extract_nutrition_facts(text: str) -> dict:
    """Extract nutrition facts from OCR text."""
    facts = {}
    for key, pattern in NUTRITION_PATTERNS.items():
        match = pattern.search(text)
        if match:
            try:
                facts[key] = float(match.group(1))
            except ValueError:
                pass
    return facts


def parse_product_text(ocr_text: str) -> dict:
    """
    Parse all relevant fields from raw OCR text.
    Returns a dict with extracted product information.
    """
    return {
        "raw_text": ocr_text,
        "fssai_number": extract_fssai(ocr_text),
        "expiry_date": extract_expiry_date(ocr_text),
        "manufacture_date": extract_manufacture_date(ocr_text),
        "ingredients": extract_ingredients(ocr_text),
        "nutrition_facts": extract_nutrition_facts(ocr_text),
    }
