import torch
from typing import List, Union
from PIL import Image
import logging

from colpali_engine.models import ColPali, ColPaliProcessor
from src.core.config import settings

logger = logging.getLogger(__name__)

class ColPaliService:
    def __init__(self):
        self.device = self._get_device()
        self.model_id = settings.model_id
        
        logger.info(f"Loading ColPali model '{self.model_id}' on device '{self.device}'...")
        
        self.model = ColPali.from_pretrained(
            self.model_id, 
            torch_dtype=torch.bfloat16, 
            device_map=self.device
        ).eval()
        
        self.processor = ColPaliProcessor.from_pretrained(self.model_id)
        logger.info("ColPali model loaded successfully.")

    def _get_device(self) -> str:
        if settings.use_gpu:
            if torch.cuda.is_available():
                return "cuda"
            elif torch.backends.mps.is_available():
                return "mps"
            logger.warning("GPU requested but not available. Falling back to CPU.")
        else:
            logger.info("GPU explicitly disabled in settings. Using CPU.")
        return "cpu"

    @torch.no_grad()
    def embed_images(self, images: List[Image.Image], batch_size: int = 1) -> List[List[List[float]]]:
        """
        Embeds a list of PIL Images into a multi-vector representation (ColPali).
        Returns a list of multi-vectors (one list of vectors per image).
        Uses batching to prevent OOM errors.
        """
        all_embeddings = []
        
        for i in range(0, len(images), batch_size):
            batch = images[i : i + batch_size]
            logger.info(f"Processing image batch {i // batch_size + 1}/{(len(images) + batch_size - 1) // batch_size}")
            
            # Process batch
            batch_processed = self.processor.process_images(batch).to(self.device)
            
            # Forward pass
            batch_embeddings = self.model(**batch_processed)
            
            # Move to CPU and store
            all_embeddings.extend(batch_embeddings.cpu().float().numpy().tolist())
            
            # Clean up
            del batch_processed
            del batch_embeddings
            if torch.cuda.is_available():
                torch.cuda.empty_cache()
                
        return all_embeddings

    @torch.no_grad()
    def embed_queries(self, queries: List[str]) -> List[List[List[float]]]:
        """
        Embeds a list of text queries into a multi-vector representation.
        Returns a list of multi-vectors.
        """
        # Process queries
        batch_queries = self.processor.process_queries(queries).to(self.device)
        
        # Forward pass
        query_embeddings = self.model(**batch_queries)
        
        # Move to CPU, convert to float32, and convert to nested lists
        embeddings_list = query_embeddings.cpu().float().numpy().tolist()
        return embeddings_list
