import uuid
import logging
from typing import List, Dict, Any, Optional

from qdrant_client import QdrantClient
from qdrant_client.http import models
from src.core.config import settings

logger = logging.getLogger(__name__)

class QdrantService:
    def __init__(self):
        self.client = QdrantClient(url=settings.qdrant_url)
        self.collection_name = settings.collection_name
        self._ensure_collection_exists()

    def _ensure_collection_exists(self):
        try:
            collections = self.client.get_collections().collections
            collection_names = [col.name for col in collections]
            
            if self.collection_name not in collection_names:
                logger.info(f"Collection '{self.collection_name}' not found. Creating...")
                
                # ColPali outputs embeddings with dim=128 for multivectors
                # Depending on the version, the dimension might be different, commonly 128
                DIMENSION = 128
                
                self.client.create_collection(
                    collection_name=self.collection_name,
                    vectors_config=models.VectorParams(
                        size=DIMENSION,
                        distance=models.Distance.COSINE,
                        multivector_config=models.MultiVectorConfig(
                            comparator=models.MultiVectorComparator.MAX_SIM
                        )
                    )
                )
                logger.info(f"Collection '{self.collection_name}' created successfully.")
            else:
                logger.info(f"Collection '{self.collection_name}' already exists.")
        except Exception as e:
            logger.error(f"Failed to check/create Qdrant collection: {str(e)}")
            raise e

    def insert_pages(self, document_id: str, page_vectors: List[List[List[float]]], payloads: List[Dict[str, Any]]):
        """
        Inserts multivectors and corresponding payloads into Qdrant.
        """
        if len(page_vectors) != len(payloads):
            raise ValueError("Lengths of vectors and payloads must match.")
        
        points = []
        for i, (multivector, payload) in enumerate(zip(page_vectors, payloads)):
            # Ensure payload has document_id
            payload["document_id"] = document_id
            
            point_id = str(uuid.uuid5(uuid.NAMESPACE_DNS, f"{document_id}_page_{i+1}"))
            
            points.append(
                models.PointStruct(
                    id=point_id,
                    vector=multivector,
                    payload=payload
                )
            )
            
        self.client.upsert(
            collection_name=self.collection_name,
            points=points
        )
        logger.info(f"Inserted {len(points)} pages for document '{document_id}'.")

    def search(self, query_vector: List[List[float]], top_k: int = 5, document_id: Optional[str] = None) -> List[models.ScoredPoint]:
        """
        Searches the collection using a multi-vector query.
        """
        query_filter = None
        if document_id:
            query_filter = models.Filter(
                must=[
                    models.FieldCondition(
                        key="document_id",
                        match=models.MatchValue(value=document_id)
                    )
                ]
            )

        search_result = self.client.search(
            collection_name=self.collection_name,
            query_vector=query_vector,
            query_filter=query_filter,
            limit=top_k,
        )
        
        return search_result
