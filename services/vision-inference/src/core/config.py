from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    app_name: str = "Vision Inference Service"
    qdrant_url: str = "local"
    collection_name: str = "vision_documents"
    
    # Model configuration
    model_id: str = "vidore/colpali-v1.2"
    device: str = "cuda" # Overridden dynamically in service if CUDA not available
    poppler_path: str | None = None # Path to poppler/Library/bin, e.g., C:\ProgramData\chocolatey\lib\poppler\tools\poppler\Library\bin
    use_gpu: bool = True
    
    class Config:
        env_file = ".env"

settings = Settings()
