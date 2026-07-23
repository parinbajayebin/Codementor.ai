"""
config.py - Central configuration for CodeMentor AI

Loads settings from the environment and the optional .env file.
"""

import os
from pathlib import Path
from pydantic_settings import BaseSettings


# Find the .env file: check backend/ first, then project root
def find_env_file() -> str:
    """Look for .env in current dir, then parent dir (project root)."""
    current = Path(__file__).resolve().parent.parent  # backend/
    if (current / ".env").exists():
        return str(current / ".env")
    project_root = current.parent  # codementor-ai/
    if (project_root / ".env").exists():
        return str(project_root / ".env")
    return ".env"  # fallback


class Settings(BaseSettings):
    """
    All environment variables used by the application.
    Pydantic automatically reads from .env file.
    """

    # --- Required Variables ---

    # Optional OpenRouter API key for generating answers
    openrouter_api_key: str = ""

    # Qdrant Cloud connection URL (required from Phase 2 onwards)
    qdrant_mode: str = "local"
    data_directory: Path = Path(".codementor-data")
    qdrant_url: str = ""

    # Qdrant Cloud API key (required from Phase 2 onwards)
    qdrant_api_key: str = ""

    # --- Optional Variables ---

    # HuggingFace token (not required for public models)
    hf_token: str = ""

    # Redis connection URL
    redis_url: str = ""

    # --- Application Settings ---

    # Name of the Qdrant collection for storing code chunks
    collection_name: str = "code_chunks"

    # Directory where cloned repos are temporarily stored
    clone_directory: str = "cloned_repos"

    # Maximum file size to process (in bytes) - 100KB
    max_file_size: int = 100_000

    # Maximum number of files to process per repository
    max_files_per_repo: int = 500

    # Embedding model name
    embedding_model: str = "BAAI/bge-small-en-v1.5"

    # Embedding vector dimension
    embedding_dimension: int = 384

    # LLM model name on OpenRouter
    llm_model: str = "openrouter/free"

    # Chunk size in characters (roughly 500 tokens)
    chunk_size: int = 2000

    # Chunk overlap in characters (roughly 50 tokens)
    chunk_overlap: int = 200

    # Number of similar chunks to retrieve
    top_k: int = 5

    # CORS allowed origins (accepts comma-separated string, wildcard *, or list)
    allowed_origins: str = "*"

    @property
    def cors_origins(self) -> list[str]:
        """Parse allowed_origins string into a clean list of origins for CORS middleware."""
        val = str(self.allowed_origins).strip()
        if not val or val == "*":
            return ["*"]
        if val.startswith("[") and val.endswith("]"):
            import json
            try:
                parsed = json.loads(val)
                if isinstance(parsed, list):
                    return [str(x).strip() for x in parsed if str(x).strip()]
            except Exception:
                pass
        return [origin.strip() for origin in val.split(",") if origin.strip()]

    class Config:
        env_file = find_env_file()
        env_file_encoding = "utf-8"


# Create a single settings instance used across the entire app
settings = Settings()
