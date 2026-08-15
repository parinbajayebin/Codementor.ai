"""Retrieve repo-scoped candidates and rerank them for useful, diverse evidence."""

from collections import Counter
import hashlib
import json
import re

from app.config import settings
from app.services import embedding_service, vector_service
from app.utils.cache import cache

_TOKEN = re.compile(r"[A-Za-z][A-Za-z0-9]*")
_IDENTIFIER = re.compile(r"[A-Za-z_][A-Za-z0-9_]*")
CANDIDATE_LIMIT = 40
_CAMEL = re.compile(r"(?<=[a-z0-9])(?=[A-Z])")
_DECLARATION = re.compile(
    r"\b(?:class|def|function|interface|struct|enum|func|fn|trait|type)\s+([A-Za-z_]\w*)"
)
_STOP = set(
    "a an and are about can code codebase could do does explain find for from how in is it me "
    "of on or repository show tell that the this to was what where which who why with work works "
    "class declare declared declares define defined function".split()
)
_MAX_CONTEXT_CHARS = 12_000


def _terms(text):
    return {token.lower() for token in _TOKEN.findall(_CAMEL.sub(" ", text)) if token.lower() not in _STOP}


def _overlaps(first, second):
    if first["file_path"] != second["file_path"]:
        return False
    overlap = min(first["end_line"], second["end_line"]) - max(first["start_line"], second["start_line"]) + 1
    shortest = min(
        first["end_line"] - first["start_line"] + 1,
        second["end_line"] - second["start_line"] + 1,
    )
    return shortest > 0 and overlap / shortest >= 0.55


def rerank_candidates(question, candidates, limit):
    """Blend cosine similarity with identifier, declaration and path matches."""
    query_terms = _terms(question)
    query_identifiers = {item.lower() for item in _IDENTIFIER.findall(question)} - _STOP
    count = max(1, len(query_terms))
    scored = []
    for candidate in candidates:
        content = candidate["content"]
        if not content.strip():
            continue
        content_match = len(query_terms & _terms(content)) / count
        path_match = len(query_terms & _terms(candidate["file_path"])) / count
        definitions = {name.lower() for name in _DECLARATION.findall(content)}
        definition_match = len(query_identifiers & definitions) / max(1, len(query_identifiers))
        score = candidate["score"] + 0.10 * content_match + 0.14 * path_match + 0.25 * definition_match
        scored.append((score, candidate, " ".join(content.split())))

    selected = []
    seen = set()
    per_file = Counter()
    budget = _MAX_CONTEXT_CHARS
    while scored and len(selected) < limit:
        index = max(range(len(scored)), key=lambda i: scored[i][0] - 0.10 * per_file[scored[i][1]["file_path"]])
        score, candidate, normalized = scored.pop(index)
        cost = len(candidate["content"]) + len(candidate["file_path"]) + 110
        if normalized in seen or cost > budget or any(_overlaps(candidate, prior) for prior in selected):
            continue
        budget -= cost
        seen.add(normalized)
        per_file[candidate["file_path"]] += 1
        selected.append({**candidate, "ranking_score": round(score, 4)})
    return selected


def search_repository(question: str, repo_id: str, top_k: int | None = None) -> list[dict]:
    limit = settings.top_k if top_k is None else top_k
    query_hash = hashlib.sha256(f"{limit}:{question}".encode()).hexdigest()[:24]
    key = f"search:{repo_id}:v2:{query_hash}"
    cached = cache.get(key)
    if cached is not None:
        return cached
    embedding = embedding_service.generate_embedding(question)
    candidates = vector_service.search_similar_chunks(embedding, repo_id, top_k=max(CANDIDATE_LIMIT, limit))
    results = rerank_candidates(question, candidates, limit)
    cache.set(key, results, ttl_seconds=600)
    return results


def format_context_for_llm(search_results: list[dict]) -> str:
    """Serialize source text as data and preserve the citation mapping."""
    return json.dumps([
        {
            "source": index,
            "path": item["file_path"],
            "start_line": item["start_line"],
            "end_line": item["end_line"],
            "code": item["content"],
        }
        for index, item in enumerate(search_results, 1)
    ], ensure_ascii=False)
