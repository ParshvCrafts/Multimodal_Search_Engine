# Interlace (ASOS multimodal fashion search)

FastAPI + FashionCLIP + FAISS + BM25 backend (`backend/app/`) over 29,971 ASOS products; Next.js frontend (`frontend/`). Live: backend on HuggingFace Spaces, frontend on Vercel. Rigor: Tier 2-3 (deployed class/portfolio project; `main` auto-deploys the frontend).

Docs hub: `docs/INDEX.md`. Status of any feature: `docs/FEATURES.md` (grep `^## `). Read only the section you need.

## Commands (run backend from repo root)
- Backend tests: `py -3.11 -m pytest backend/tests -q` (default `python` on this machine lacks torch/numpy)
- Backend dev: `py -3.11 -m uvicorn backend.app.main:app --reload --port 8000`
- Frontend: `cd frontend && npm run dev`; gate before push: `npx tsc --noEmit` (Vercel build fails otherwise)

## Rules
- `main` pushes redeploy Vercel. Backend deploys go through the `hf-clean` orphan branch only (`docs/DEPLOYMENT.md`); never push `main` to the `hf` remote.
- Runtime data `asos_clean.csv` and `asos_engine/` stay at repo root (paths in `backend/app/config.py`).
- `docs/archive/` is history, hidden from search by `.ignore`; do not treat it as current.
- After changing behavior, update the matching `docs/FEATURES.md` section (status + evidence + date).
