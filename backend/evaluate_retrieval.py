"""Compare dense retrieval with reranking on a local itsdangerous checkout."""

import argparse
from math import sqrt
from pathlib import Path

from app.services.chunking_service import chunk_parsed_files
from app.services.embedding_service import generate_embedding, generate_embeddings_batch
from app.services.parser_service import scan_repository
from app.services.retrieval_service import CANDIDATE_LIMIT, rerank_candidates

CASES = [
    ("Where is Signer defined?", "signer.py", "class Signer"),
    ("Where is TimestampSigner defined?", "timed.py", "class TimestampSigner"),
    ("Where is URLSafeTimedSerializer declared?", "url_safe.py", "class URLSafeTimedSerializer"),
    ("Where is the base Serializer class defined?", "serializer.py", "class Serializer"),
    ("Which code declares BadSignature?", "exc.py", "class BadSignature"),
    ("How is a signature made from a value?", "signer.py", "def get_signature"),
    ("How are fallback signers used to deserialize old values?", "serializer.py", "def iter_unsigners"),
    ("How does timestamp validation enforce a maximum age?", "timed.py", "max_age"),
]


def reciprocal_rank(results, filename, evidence):
    for rank, result in enumerate(results, 1):
        if result["file_path"] == f"src/itsdangerous/{filename}" and evidence in result["content"]:
            return 1 / rank
    return 0.0


def evaluate(checkout):
    # Normalize explicitly so the comparison uses cosine for either embedding runtime.
    files, _ = scan_repository(str(checkout))
    chunks = chunk_parsed_files(files, "evaluation")
    payloads = [chunk.to_payload() for chunk in chunks]
    vectors = generate_embeddings_batch([chunk.content for chunk in chunks])
    norms = [sqrt(sum(value * value for value in vector)) for vector in vectors]
    dense_ranks = []
    reranked_ranks = []
    for question, filename, evidence in CASES:
        query = generate_embedding(question)
        query_norm = sqrt(sum(value * value for value in query))
        candidates = [
            {**payload, "score": sum(left * right for left, right in zip(query, vector)) / (query_norm * norm)}
            for payload, vector, norm in zip(payloads, vectors, norms)
        ]
        dense = sorted(candidates, key=lambda item: item["score"], reverse=True)[:CANDIDATE_LIMIT]
        dense_ranks.append(reciprocal_rank(dense[:5], filename, evidence))
        reranked_ranks.append(reciprocal_rank(rerank_candidates(question, dense, 5), filename, evidence))
        print(f"{question} | dense RR {dense_ranks[-1]:.2f} | reranked RR {reranked_ranks[-1]:.2f}")
    for label, ranks in (("Dense", dense_ranks), ("Reranked", reranked_ranks)):
        print(f"{label}: MRR@5 {sum(ranks) / len(ranks):.3f}, Hit@5 {sum(rank > 0 for rank in ranks)}/{len(ranks)}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("checkout", type=Path)
    args = parser.parse_args()
    if not (args.checkout / "src/itsdangerous/signer.py").is_file():
        parser.error("checkout must point to an itsdangerous repository checkout")
    evaluate(args.checkout)
