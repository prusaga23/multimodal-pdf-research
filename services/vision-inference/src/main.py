import logging
from contextlib import asynccontextmanager
from typing import Any, Dict
import os

from fastapi import FastAPI, HTTPException, UploadFile, File, Form, Depends
from fastapi.middleware.cors import CORSMiddleware

from src.core.config import settings
from src.models.api_models import VisionSearchRequest, VisionSearchResponse, Base64Image, IndexDocumentResponse
from src.services.colpali_service import ColPaliService
from src.services.qdrant_service import QdrantService
from src.utils.pdf_utils import convert_pdf_bytes_to_images, pil_image_to_base64

# Configure basic logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger(__name__)

# Global instances for dependency injection
colpali_service: ColPaliService | None = None
qdrant_service: QdrantService | None = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    global colpali_service, qdrant_service
    print("--- STARTING LIFESPAN ---")
    logger.info("Initializing services on startup...")
    # Initialize services
    colpali_service = ColPaliService()
    qdrant_service = QdrantService()
    logger.info("Services initialized.")

    yield
    # Cleanup on shutdown (if any)
    logger.info("Shutting down services...")

app = FastAPI(
    title=settings.app_name,
    description="Vision Inference Service using ColPali and Qdrant for Multimodal RAG",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dependency to get services
def get_colpali() -> ColPaliService:
    if colpali_service is None:
        raise HTTPException(status_code=503, detail="ColPali service not initialized")
    return colpali_service

def get_qdrant() -> QdrantService:
    if qdrant_service is None:
        raise HTTPException(status_code=503, detail="Qdrant service not initialized")
    return qdrant_service

@app.get("/health")
def health_check():
    return {"status": "ok", "service": settings.app_name}

@app.post("/embed", response_model=IndexDocumentResponse)
async def index_pdf(
    document_id: str = Form(..., description="A unique identifier for the document"),
    file: UploadFile = File(..., description="PDF file to be indexed"),
    colpali: ColPaliService = Depends(get_colpali),
    qdrant: QdrantService = Depends(get_qdrant)
):
    """
    Receives a PDF file, converts its pages to images, extracts multivector 
    embeddings using ColPali, and stores them in Qdrant with base64 payloads.
    """
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
        
    try:
        content = await file.read()
        logger.info(f"Converting PDF '{file.filename}' to images...")
        images = convert_pdf_bytes_to_images(content)
        
        if not images:
            raise HTTPException(status_code=400, detail="No pages found in the PDF.")
        
        logger.info(f"Extracted {len(images)} pages. Embedding with ColPali...")
        # Get list of multivectors (one per page)
        multi_vectors = colpali.embed_images(images)
        
        logger.info("Preparing payloads with base64 images...")
        payloads = []
        for i, img in enumerate(images):
            base64_str = pil_image_to_base64(img)
            payloads.append({
                "pageNumber": i + 1,
                "base64": base64_str,
                "filename": file.filename
            })
            
        logger.info("Storing in Qdrant...")
        qdrant.insert_pages(document_id, multi_vectors, payloads)
        
        return IndexDocumentResponse(
            document_id=document_id,
            pages_indexed=len(images),
            message="Document indexed successfully."
        )

    except Exception as e:
        logger.error(f"Error during indexing: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/search", response_model=VisionSearchResponse)
async def search_vision(
    request: VisionSearchRequest,
    colpali: ColPaliService = Depends(get_colpali),
    qdrant: QdrantService = Depends(get_qdrant)
):
    """
    Takes a text query, embeds it into a multivector using ColPali, 
    and searches Qdrant for the most relevant PDF pages based on visual content.
    """
    try:
        logger.info(f"Embedding query: '{request.query}'")
        # embed_queries returns a list of multivectors, we just need the first one
        query_vectors = colpali.embed_queries([request.query])
        query_multivector = query_vectors[0]
        
        logger.info(f"Searching Qdrant for top {request.top_k} results...")
        search_results = qdrant.search(
            query_vector=query_multivector, 
            top_k=request.top_k, 
            document_id=request.document_id
        )
        
        results: list[Base64Image] = []
        for point in search_results:
            payload = point.payload or {}
            
            # Extract metadata excluding the base64 and page number
            metadata = {k: v for k, v in payload.items() if k not in ["base64", "pageNumber"]}
            
            img = Base64Image(
                base64=payload.get("base64", ""),
                pageNumber=payload.get("pageNumber"),
                score=point.score,
                metadata=metadata
            )
            results.append(img)
            
        return VisionSearchResponse(results=results)
        
    except Exception as e:
        logger.error(f"Error during search: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))
