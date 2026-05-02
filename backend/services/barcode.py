"""
Barcode scanning service using pyzbar and OpenCV.
"""
import logging
import numpy as np
import cv2
from typing import Optional

logger = logging.getLogger(__name__)


def _decode_with_opencv(image: np.ndarray) -> Optional[str]:
    """Fallback barcode/QR decoding with OpenCV when pyzbar is unavailable."""
    try:
        detector = cv2.barcode_BarcodeDetector()
        decoded, _, _ = detector.detectAndDecode(image)
        if decoded:
            return decoded
    except Exception:
        pass

    try:
        qr_detector = cv2.QRCodeDetector()
        decoded, _, _ = qr_detector.detectAndDecode(image)
        if decoded:
            return decoded
    except Exception:
        pass

    return None


def _decode_all_with_opencv(image: np.ndarray) -> list[dict]:
    """Fallback multi-barcode/QR decode result format compatible with pyzbar output."""
    items: list[dict] = []

    try:
        detector = cv2.barcode_BarcodeDetector()
        ok, decoded_info, _, points = detector.detectAndDecodeMulti(image)
        if ok and decoded_info:
            for i, value in enumerate(decoded_info):
                if not value:
                    continue
                rect = {"x": 0, "y": 0, "w": 0, "h": 0}
                if points is not None and len(points) > i:
                    xs = [int(p[0]) for p in points[i]]
                    ys = [int(p[1]) for p in points[i]]
                    rect = {
                        "x": min(xs),
                        "y": min(ys),
                        "w": max(xs) - min(xs),
                        "h": max(ys) - min(ys),
                    }
                items.append({"type": "BARCODE", "data": value, "rect": rect})
    except Exception:
        pass

    try:
        qr_detector = cv2.QRCodeDetector()
        value, points, _ = qr_detector.detectAndDecode(image)
        if value:
            rect = {"x": 0, "y": 0, "w": 0, "h": 0}
            if points is not None and len(points) >= 4:
                xs = [int(p[0]) for p in points]
                ys = [int(p[1]) for p in points]
                rect = {
                    "x": min(xs),
                    "y": min(ys),
                    "w": max(xs) - min(xs),
                    "h": max(ys) - min(ys),
                }
            items.append({"type": "QRCODE", "data": value, "rect": rect})
    except Exception:
        pass

    return items


def scan_barcode_from_bytes(image_bytes: bytes) -> Optional[str]:
    """
    Scan barcode/QR code from image bytes.
    Returns barcode data string or None.
    """
    # Decode image
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if img is None:
        return None

    try:
        from pyzbar import pyzbar

        # Try original image first
        barcodes = pyzbar.decode(img)
        if barcodes:
            return barcodes[0].data.decode("utf-8")

        # Try grayscale
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        barcodes = pyzbar.decode(gray)
        if barcodes:
            return barcodes[0].data.decode("utf-8")

        # Try with sharpening
        kernel = np.array([[0, -1, 0], [-1, 5, -1], [0, -1, 0]])
        sharpened = cv2.filter2D(gray, -1, kernel)
        barcodes = pyzbar.decode(sharpened)
        if barcodes:
            return barcodes[0].data.decode("utf-8")

        return _decode_with_opencv(img)

    except ImportError:
        logger.warning("pyzbar not available. Falling back to OpenCV detector")
        return _decode_with_opencv(img)
    except Exception as e:
        logger.warning(f"pyzbar decode failed, using OpenCV fallback: {e}")
        return _decode_with_opencv(img)


def scan_all_barcodes(image_bytes: bytes) -> list[dict]:
    """
    Scan all barcodes from image, return list of {type, data}.
    """
    try:
        from pyzbar import pyzbar

        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if img is None:
            return []

        barcodes = pyzbar.decode(img)
        decoded = [
            {
                "type": b.type,
                "data": b.data.decode("utf-8"),
                "rect": {"x": b.rect.left, "y": b.rect.top, "w": b.rect.width, "h": b.rect.height}
            }
            for b in barcodes
        ]
        if decoded:
            return decoded

        return _decode_all_with_opencv(img)
    except Exception as e:
        logger.warning(f"Barcode scan error: {e}")
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img is None:
            return []
        return _decode_all_with_opencv(img)
