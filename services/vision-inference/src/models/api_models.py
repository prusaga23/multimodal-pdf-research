from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

class Base64Image(BaseModel):
    base64: str = Field(description="Base64 encoded string of the image")
    pageNumber: Optional[int] = Field(default=None, description="Page number from the original PDF")
    score: Optional[float] = Field(default=None, description="Similarity score from ColPali")
    metadata: Optional[Dict[str, Any]] = Field(default=None, description="Additional metadata")

class VisionSearchRequest(BaseModel):
    query: str = Field(description="The user's text query")
    top_k: int = Field(default=5, description="Number of top pages to retrieve")
    document_id: Optional[str] = Field(default=None, description="Optional document ID to restrict search")

class VisionSearchResponse(BaseModel):
    results: List[Base64Image]

class IndexDocumentResponse(BaseModel):
    document_id: str
    pages_indexed: int
    message: str
