"""
Qdrant persistence for ColPali-style page embeddings.

Each page is stored as a *multivector* (many small vectors per page), which
matches late-interaction retrieval: the query is also a multivector and Qdrant
scores using the configured multivector comparator (MAX_SIM here).
"""
import uuid
import logging
from typing import List, Dict, Any, Optional

from qdrant_client import QdrantClient
from qdrant_client.http import models
from src.core.config import settings

logger = logging.getLogger(__name__)


class QdrantService:
    """Connects to Qdrant, ensures the target collection exists, and upserts/searches pages."""

    def __init__(self):
        if settings.qdrant_url == ":memory:":
            self.client = QdrantClient(location=":memory:")
        elif settings.qdrant_url == "local":
            self.client = QdrantClient(path="./qdrant_storage")
        else:
            self.client = QdrantClient(url=settings.qdrant_url)
        self.collection_name = settings.collection_name
        # On startup we lazily create the collection so local/dev runs work without manual setup.
        self._ensure_collection_exists()

    def _ensure_collection_exists(self):
        """Create the collection once if missing; otherwise no-op. Schema must match ColPali output dims."""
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
                        # Multivector: each point stores N×dim floats; MAX_SIM aligns with ColPali-style scoring.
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
        Upsert page embeddings and metadata for one document.

        `page_vectors[i]` is the multivector for page i (shape: num_patches × dim).
        `payloads[i]` is arbitrary JSON-serializable metadata for that page.
        """
        if len(page_vectors) != len(payloads):
            raise ValueError("Lengths of vectors and payloads must match.")

        points = []
        for i, (multivector, payload) in enumerate(zip(page_vectors, payloads)):
            # Used by search() when filtering to a single document.
            payload["document_id"] = document_id

            # Deterministic UUID so re-indexing the same document updates the same points instead of duplicating.
            point_id = str(uuid.uuid5(uuid.NAMESPACE_DNS, f"{document_id}_page_{i+1}"))

            points.append(
                models.PointStruct(
                    id=point_id,
                    vector=multivector,
                    payload=payload
                )
            )

        # Upsert: insert new points or replace vectors/payloads for existing ids.
        self.client.upsert(
            collection_name=self.collection_name,
            points=points
        )
        logger.info(f"Inserted {len(points)} pages for document '{document_id}'.")

    def search(self, query_vector: List[List[float]], top_k: int = 5, document_id: Optional[str] = None) -> List[models.ScoredPoint]:
        """
        Multivector similarity search against stored pages.

        `query_vector` matches the ColPali query embedding shape (patches × dim).
        If `document_id` is set, only points tagged with that id are considered.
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

        search_result = self.client.query_points(
            collection_name=self.collection_name,
            query=query_vector,
            query_filter=query_filter,
            limit=top_k,
        ).points

        return search_result
