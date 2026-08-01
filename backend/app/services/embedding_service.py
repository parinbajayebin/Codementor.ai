"""Generate code and query embeddings using one CPU ONNX model."""

import os
from threading import Lock

from app.config import settings

# Apply this before Qdrant or FastEmbed imports Hugging Face Hub.
os.environ.setdefault("HF_HUB_DISABLE_XET", "1")
if settings.hf_token:
    os.environ.setdefault("HF_TOKEN", settings.hf_token)

_model = None
_model_lock = Lock()


def load_embedding_model():
    global _model
    with _model_lock:
        if _model is None:
            from fastembed import TextEmbedding

            _model = TextEmbedding(
                model_name=settings.embedding_model, threads=1, enable_cpu_mem_arena=False
            )
        return _model


def generate_embedding(text: str) -> list[float]:
    return generate_embeddings_batch([text])[0]


def generate_embeddings_batch(texts: list[str], batch_size: int = 1) -> list[list[float]]:
    if not texts:
        return []
    model = load_embedding_model()
    return [embedding.tolist() for embedding in model.embed(texts, batch_size=batch_size)]
