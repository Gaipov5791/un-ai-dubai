# UN-AI Dubai

Multilingual outpatient clinic AI agent for the Create AI Agents Championship.
Category: **Best Business AI Agent**.

Demo Environment — Simulated Dubai Clinic EMR (Sample Data).

## Run locally

```powershell
cd C:\Users\кибер\Desktop\AI-Studio\un-ai-dubai
python -m pip install -r requirements.txt
cd frontend
npm install
npm run build
cd ..
python -m uvicorn backend.main:app --reload --port 8000
```

Open http://127.0.0.1:8000

API docs: http://127.0.0.1:8000/docs

`GEMINI_API_KEY` and `MODEL_NAME` live in local `.env`. `.env` is gitignored.
Default model: `gemini-3.5-flash-lite`. Switch with one line: `MODEL_NAME=gemini-3.8-flash`.

## Deploy on Render (free Web Service)

Blueprint file: `render.yaml`.

- Build: `cd frontend && npm ci && npm run build && cd .. && pip install -r requirements.txt`
- Start: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
- Health check: `/api/health`

In the Render dashboard set `GEMINI_API_KEY`. `MODEL_NAME` defaults to `gemini-3.5-flash-lite`.

On a fresh container the app creates SQLite at `data/clinic.db` and seeds the simulated Dubai clinic. `eval/results.json` and `eval/baseline.json` ship with the repo so Test Results & Agent Card loads immediately.

Free instances sleep after idle time and lose local SQLite on restart; the next boot reseeds sample data.

See [SPEC.md](SPEC.md).
