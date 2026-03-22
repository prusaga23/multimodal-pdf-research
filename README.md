# Multimodal PDF Research Agent

This project implements a State-of-the-Art Agentic Multimodal Retrieval-Augmented Generation (RAG) system. Unlike traditional text-based RAG, this system uses **ColPali** to process complex visually rich documents (PDFs containing charts, tables, and diverse layouts) by treating document pages as images. A **LangGraph.js** state machine orchestrates the reasoning loop, utilizing **Gemini** (or other configurable LLMs) to grade relevance and synthesize final answers with page-level citations.

## System Architecture

The project is structured as a monorepo with three core components:

1.  **Vision Inference Service (`/services/vision-inference`)**:
    *   A Python/FastAPI service wrapping the `vidore/colpali-v1.2` model.
    *   Handles PDF-to-image conversion (via Poppler) and generates multi-vector embeddings.
    *   Manages a local **Qdrant** vector database configured for late-interaction multivector search (`MAX_SIM`).
    *   Optimized for 8GB VRAM GPUs (e.g., RTX 4060) using batching and memory management flags.
2.  **Orchestrator (`/services/orchestrator`)**:
    *   A Node.js/TypeScript service using **LangGraph.js**.
    *   Implements an agentic workflow: **Planner** (breaks down query) -> **Retriever** (queries Vision Service) -> **Grader** (evaluates visual relevance) -> **Synthesizer** (generates final answer).
    *   Exposes a `/chat` endpoint using Server-Sent Events (SSE) to stream the agent's "thinking" state.
    *   Supports dynamic LLM routing (Gemini, OpenAI, Anthropic) via a factory pattern.
3.  **Web Dashboard (`/apps/web`)**:
    *   A Next.js 14 App Router frontend styled with Tailwind CSS.
    *   Provides a chat interface that visualizes the LangGraph execution steps in real-time.

## Prerequisites

*   **Node.js**: v18+ (v22 recommended)
*   **Python**: 3.11+
*   **Poppler**: Required for PDF-to-image conversion. Must be installed and accessible.
    *   *Windows*: `choco install poppler` (or manual download).
    *   *Linux*: `sudo apt-get install poppler-utils`.
    *   *Mac*: `brew install poppler`.
*   **GPU (Optional but Highly Recommended)**: An NVIDIA GPU (e.g., RTX 4060) significantly accelerates ColPali embedding.

## Environment Setup

1.  Create a `.env` file in the root directory and copy its contents to `services/orchestrator/.env`:

```env
# LLM Providers
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4o
ANTHROPIC_API_KEY=your_anthropic_api_key_here
ANTHROPIC_MODEL=claude-3-5-sonnet-20240620
GOOGLE_API_KEY=your_google_api_key_here
GEMINI_MODEL=gemini-2.5-flash
DEFAULT_MODEL=gemini # Switch to openai or anthropic as needed

# Observability (Optional)
LANGSMITH_API_KEY=your_langsmith_api_key_here
LANGSMITH_TRACING=false
LANGSMITH_PROJECT=multimodal-pdf-research

# System Config
POPPLER_PATH=C:\path\to\your\poppler\bin # Crucial for Windows
USE_GPU=true
PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True # Recommended for 8GB VRAM GPUs
```

## Installation & Running

### Option 1: Local Development (Recommended for GPU Usage)

This method ensures the Vision Service utilizes your local host's GPU.

**1. Start the Vision Inference Service & Qdrant:**
```bash
cd services/vision-inference
python -m venv venv
# Activate venv (e.g., .\venv\Scripts\Activate.ps1 on Windows)

# Install GPU-enabled PyTorch (Example for CUDA 12.4)
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu124
pip install -r requirements.txt

# Start the service (runs on port 8000)
uvicorn src.main:app --host 0.0.0.0 --port 8000
```

**2. Index Documents:**
Place your PDF files into `data/pdfs/`.
```bash
# From the project root, ensure you are in the Python venv
pip install requests
python scripts/index_pdfs.py
```

**3. Start the Orchestrator:**
```bash
cd services/orchestrator
npm install
npm run dev # Runs on port 3001
```

**4. Start the Web Dashboard:**
```bash
cd apps/web
npm install
npm run dev # Runs on port 3000
```

### Option 2: Docker Compose

If you have Docker Desktop running and configured for NVIDIA Container Toolkit, you can run the entire stack:
```bash
docker-compose up --build
```
*(Note: You still need to run `python scripts/index_pdfs.py` locally to ingest documents).*

## Testing the Pipeline

A smoke test is provided to verify the end-to-end integration (Retrieval -> Grading -> Synthesis) against the indexed Qdrant data.

From the project root:
```bash
npm test
```
This executes `services/orchestrator/tests/smoke.test.ts`, providing a detailed terminal output of the agent's reasoning loop.

## Key Design Decisions

*   **Late Interaction Retrieval**: Standard text chunking fails on complex PDFs. ColPali creates embeddings for visual patches of a page, preserving layout, tables, and charts.
*   **LangGraph Orchestration**: The reasoning loop is deterministic. If the `Grader` node determines the retrieved images do not contain the answer, it can route the graph to rewrite the query or halt, preventing hallucinations.
*   **Modularity**: The `IDocumentRetriever` interface allows swapping the ColPali service for standard text-based vector search if needed. LLMs are instantiated via a factory pattern for easy provider switching.