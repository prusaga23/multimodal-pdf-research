from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    app_name: str = "Vision Inference Service"
    qdrant_url: str = "http://localhost:6333"
    collection_name: str = "vision_documents"
    
    # Model configuration
    model_id: str = "vidore/colpali-v1.2"
    device: str = "cuda" # Overridden dynamically in service if CUDA not available
    
    class Config:
        env_file = ".env"

settings = Settings()
