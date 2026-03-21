import base64
from io import BytesIO
from typing import List
from PIL import Image
import pdf2image
import logging # Added logging import
from src.core.config import settings

logger = logging.getLogger(__name__) # Initialized logger

def convert_pdf_bytes_to_images(pdf_bytes: bytes, dpi: int = 200) -> List[Image.Image]:
    """
    Converts a raw PDF byte stream into a list of PIL Images.
    """
    try:
        logger.info(f"Attempting PDF conversion with hardcoded poppler_path.")
        images = pdf2image.convert_from_bytes(pdf_bytes, dpi=dpi, poppler_path="C:\\ProgramData\\chocolatey\\lib\\poppler-25.12.0\\Library\\bin")
        return images
    except Exception as e:
        raise ValueError(f"Failed to convert PDF to images: {str(e)}")

def pil_image_to_base64(image: Image.Image, format: str = "JPEG", quality: int = 85) -> str:
    """
    Converts a PIL Image to a Base64 string.
    """
    buffered = BytesIO()
    # If image has an alpha channel, convert to RGB before saving as JPEG
    if image.mode in ('RGBA', 'LA') or (image.mode == 'P' and 'transparency' in image.info):
        image = image.convert('RGB')
        
    image.save(buffered, format=format, quality=quality)
    img_str = base64.b64encode(buffered.getvalue()).decode("utf-8")
    return f"data:image/{format.lower()};base64,{img_str}"
