# CodeMentor AI

CodeMentor AI helps developers get oriented in public GitHub repositories. It indexes source files, retrieves matching snippets for natural-language questions, and shows file-and-line citations. With OpenRouter configured, it uses those snippets to generate a cited answer. The onboarding view assembles a Markdown guide from repository metadata and semantic search results.

## Run locally

Install Git, Python 3.11 or 3.12, and Node.js 24. Copy `.env.example` to `.env` if you want to configure an external service. Local storage and source search work without credentials. The first ingestion downloads the public BGE embedding model. FastEmbed runs it locally via ONNX on CPU.

From the repository root, install and start the API:

```sh
cd backend
python -m venv .venv
# Windows PowerShell
.venv/Scripts/Activate.ps1
# macOS/Linux
# source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --port 8000
```

In another terminal, start Vite:

```sh
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173. Vite proxies API requests to port 8000. For a single-process setup, run `npm run build` in `frontend` and restart FastAPI. The built app is served at http://localhost:8000 and OpenAPI docs at http://localhost:8000/docs.

## Configuration and storage

- **Generated answers** use `OPENROUTER_API_KEY` and `LLM_MODEL` (default `openrouter/free`). If the provider is unavailable, chat lists matching sources with citations. Repository snippets are sent to OpenRouter only when generation is enabled.
- **The vector index** defaults to embedded Qdrant under `DATA_DIRECTORY` (default `.codementor-data` relative to the backend working directory). To use Qdrant Cloud, set `QDRANT_MODE=cloud`, `QDRANT_URL`, and `QDRANT_API_KEY`.
- **Repository status, retrieval cache, and chat history** use SQLite in the same data directory by default. Set `REDIS_URL` to use Redis when it is available at startup.
- **Temporary Git clones** are removed after ingestion. Run a single API worker with embedded Qdrant.
- **Split hosting** can set `VITE_API_BASE_URL` when building the frontend and set `ALLOWED_ORIGINS` on the backend to the frontend origin.

## Retrieval and evaluation

1. Filter supported files from a shallow GitHub clone. Split on line boundaries with overlap and keep each chunk's file and line range.
2. Generate 384-dimensional BGE embeddings with FastEmbed ONNX. Qdrant retrieves a repository-scoped candidate pool using cosine similarity.
3. Rerank up to 40 candidates for the default five-result search. The lightweight scorer combines cosine similarity with path, identifier, and declaration matches, penalizes repeated files, and removes duplicate text and heavily overlapping ranges. This is a heuristic reranker over dense candidates. The project uses pretrained models without fine-tuning.
4. Send budgeted, numbered source records to OpenRouter. The prompt identifies repository text as untrusted data. The API checks that citation numbers resolve to retrieved code and falls back to a source list when the model is unavailable or supplies no valid references. Valid source references do not guarantee that every claim is supported.

Pass the same random UUID in the `X-CodeMentor-Session` header for chat history and to remove indexes created by that session. The frontend supplies this automatically. Repository indexes are shared, chat history expires after 24 hours, and the session token is browser-scoped rather than a user account. Internet-facing multi-user deployments still need authenticated tenancy, request quotas, monitoring, and durable storage. The first model download on a cold instance may take several minutes.

Run `python -m unittest discover -s tests` from `backend` for regression checks covering reranking, overlapping chunks, context budgets, and source alignment.

The small development benchmark labels file-and-snippet evidence for eight questions on `pallets/itsdangerous` at commit `672971d`. Dense MRR@5 was **0.550**, and reranked MRR@5 was **0.729**. Both found the expected evidence in the top five for **7 of 8** questions, with some individual questions regressing. This development set measures retrieval ranking on one repository.

Reproduce it with `python evaluate_retrieval.py /path/to/itsdangerous` from `backend`.

## Deploy

The existing deployment serves the frontend on [Vercel](https://codementor-ai-pink.vercel.app/) and the API on [Render](https://codementor-ai-jv0b.onrender.com/api/health). The production Vercel domain uses that Render API by default. For another Vercel domain or a preview deployment, set `VITE_API_BASE_URL` to the backend URL before building and include the frontend origin in Render's `ALLOWED_ORIGINS`.

For self-hosting, the Dockerfile builds the UI and serves it with FastAPI on the same origin. The app uses the host's `PORT`, defaulting to 8000. Mount a volume at `DATA_DIRECTORY` to keep the local index and chat history across deployments.
