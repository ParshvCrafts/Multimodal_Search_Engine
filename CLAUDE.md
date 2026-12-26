# Interlace (ASOS multimodal fashion search)

FastAPI + FashionCLIP + FAISS + BM25 backend (`backend/app/`) over 29,971 ASOS products; Next.js frontend (`frontend/`). Live: backend on HuggingFace Spaces, frontend on Vercel. Rigor: Tier 2-3 (deployed class/portfolio project; `main` auto-deploys the frontend).

Docs hub: `docs/INDEX.md`. Status of any feature: `docs/FEATURES.md` (grep `^## `). Read only the section you need.

## Commands (run backend from repo root)
- Backend tests: `py -3.11 -m pytest backend/tests -q` (default `python` on this machine lacks torch/numpy)
- Backend dev: `py -3.11 -m uvicorn backend.app.main:app --reload --port 8000`
- Real-engine smoke test (needs data + model, ~1 min): `ASOS_SMOKE=1 py -3.11 -m pytest backend/tests/test_smoke_real_engine.py -q`
- Benchmark (~2 min, needs data + model + system Edge/Chrome): `py -3.11 tools/benchmark.py` → `docs/benchmark/results.json`; README images and link preview: `tools/capture_readme_assets.py [url]`; charts: `tools/build_readme_assets.py`
- Browser journeys against a running site (~30 s): `py -3.11 tools/check_site.py [url]`; refresh the landing examples: `tools/capture_showcase.py`
- Frontend: `cd frontend && npm run dev`; gates before push: `npm run lint && npm run typecheck && npm run build` (CI runs the same)

## Rules
- `main` pushes redeploy Vercel. Backend deploys go through the `hf-clean` orphan branch only (`docs/DEPLOYMENT.md`); never push `main` to the `hf` remote. Deploy the backend before a frontend that depends on new API fields.
- Finish every `hf-clean` deploy by checking `main` back out; never leave this folder on `hf-clean` or create sibling worktrees (both happened and split the project across folders, cleaned 2026-11-28). The course folder above holds only class files.
- Example searches anywhere (site, README, GitHub, video) come only from the approved set (D-30); weaknesses go in `docs/LIMITATIONS.md`, never on the site or in the video.
- Runtime data `asos_clean.csv` and `asos_engine/` stay at repo root (paths in `backend/app/config.py`).
- `docs/archive/` is history, hidden from search by `.ignore`; do not treat it as current.
- After changing behavior, update the matching `docs/FEATURES.md` section (status + evidence + date).
