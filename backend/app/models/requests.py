"""
requests.py - Pydantic models for incoming API requests

Every request body is validated through these models.
If validation fails, FastAPI returns a 422 error automatically.
"""

import re

from pydantic import BaseModel, Field, field_validator


class IngestRepositoryRequest(BaseModel):
    """
    Request body for POST /api/repository/ingest

    Example:
        {"github_url": "https://github.com/user/repo"}
    """
    github_url: str

    @field_validator("github_url")
    @classmethod
    def validate_github_url(cls, url: str) -> str:
        """Make sure the URL looks like a valid GitHub repository."""
        url = url.strip()

        url = url.rstrip("/").removesuffix(".git")
        if not re.fullmatch(r"https://github\.com/[A-Za-z0-9-]+/[A-Za-z0-9_.-]+", url):
            raise ValueError("Use a GitHub repository URL like https://github.com/owner/repo.")
        if url.rsplit("/", 1)[-1] in {".", ".."}:
            raise ValueError("URL must include a repository name.")

        return url


class AskQuestionRequest(BaseModel):
    """
    Request body for POST /api/chat/ask

    Example:
        {"repo_id": "user-repo", "question": "How does auth work?"}
    """
    repo_id: str
    question: str = Field(max_length=2000)

    @field_validator("question")
    @classmethod
    def question_must_not_be_empty(cls, question: str) -> str:
        """Make sure the question is not empty."""
        if not question.strip():
            raise ValueError("Question cannot be empty.")
        return question.strip()
