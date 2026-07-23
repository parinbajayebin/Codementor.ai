# CodeMentor AI

CodeMentor AI helps developers get oriented in public GitHub repositories. It indexes source files, retrieves matching snippets for natural-language questions, and shows file-and-line citations. With OpenRouter configured, it uses those snippets to generate a cited answer. The onboarding view assembles a Markdown guide from repository metadata and semantic search results.

## Run locally

Install Git, Python 3.11 or 3.12, and Node.js 24. Copy `.env.example` to `.env` if you want to configure an external service. Local storage and source search work without credentials. The first ingestion downloads the public embedding model.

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

## Deploy

`Dockerfile` builds the UI and serves it with FastAPI on the same origin. The app uses the host's `PORT`, defaulting to 8000. `render.yaml` defines a Render Docker web service. Connect this repository as a Render Blueprint and add any external service credentials in the host's environment settings.

The Blueprint uses a paid 2 GB service to give the CPU embedding model room to run. Local storage on a hosted instance is ephemeral unless you attach a disk and point `DATA_DIRECTORY` at its mount path. Keep a credentialed deployment private or protect it at the hosting layer because the API is shared by everyone with access to the service.
