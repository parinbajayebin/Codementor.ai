"""Generate code and query embeddings using one CPU ONNX model."""

import os
from threading import Lock

from fastembed import TextEmbedding

from app.config import settings

_model = None
_model_lock = Lock()


def load_embedding_model() -> TextEmbedding:
    global _model
    with _model_lock:
        if _model is None:
            if settings.hf_token:
                os.environ.setdefault("HF_TOKEN", settings.hf_token)
            _model = TextEmbedding(model_name=settings.embedding_model, threads=1)
        return _model


def generate_embedding(text: str) -> list[float]:
    return generate_embeddings_batch([text])[0]


def generate_embeddings_batch(texts: list[str], batch_size: int = 8) -> list[list[float]]:
    if not texts:
        return []
    model = load_embedding_model()
    return [embedding.tolist() for embedding in model.embed(texts, batch_size=batch_size)]
