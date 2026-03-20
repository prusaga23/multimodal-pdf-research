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
        if torch.cuda.is_available():
            return "cuda"
        elif torch.backends.mps.is_available():
            return "mps"
        return "cpu"

    @torch.no_grad()
    def embed_images(self, images: List[Image.Image]) -> List[List[List[float]]]:
        """
        Embeds a list of PIL Images into a multi-vector representation (ColPali).
        Returns a list of multi-vectors (one list of vectors per image).
        """
        # Process images
        batch_images = self.processor.process_images(images).to(self.device)
        
        # Forward pass
        image_embeddings = self.model(**batch_images)
        
        # Move to CPU, convert to float32, and convert to nested lists
        embeddings_list = image_embeddings.cpu().float().numpy().tolist()
        return embeddings_list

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
