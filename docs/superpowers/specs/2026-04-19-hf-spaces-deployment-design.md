# Deployment Design: HuggingFace Spaces (Backend) + Vercel (Frontend)

**Date:** 2026-04-19  
**Project:** Interlace — Multimodal Fashion Search Engine  
**Goal:** Deploy the full stack for free — backend on HF Spaces Docker, frontend on Vercel.

---

## Architecture

```
User Browser
     │ HTTPS
     ▼
Vercel (Free Tier)
  Next.js 15 · TypeScript · Tailwind CSS
  NEXT_PUBLIC_API_URL = https://parshvpatel-multimodal-search-engine.hf.space
     │ HTTPS API calls to /api/v1/*
     ▼
HuggingFace Spaces (Free Tier, Docker, CPU)
  FastAPI · FashionCLIP · FAISS · BM25 · PyTorch
  Port: 7860 (HF requirement)
  Data: baked into Docker image
    /app/data/asos_clean.csv          (51 MB — product catalog)
    /app/data/asos_engine/            (236 MB — pre-built FAISS indexes)
```

---

## Backend: HuggingFace Spaces Docker

### Root-level Dockerfile

HF Spaces requires the Dockerfile at the **project root** (not `backend/`).

Key design decisions:
- Install system packages (`gcc`, `g++`, `libgomp1`) and Python deps as root
- Create non-root user uid=1000 (HF Spaces security requirement)
- `COPY asos_clean.csv` and `COPY asos_engine/` directly into the image — avoids rebuilding FAISS from scratch, which would take 3-5 hours on free CPU
- `ASOS_DATA_PATH` and `ASOS_PERSISTENT_DIR` point to those copied paths
- Port hardcoded to 7860

### Startup sequence (per cold start)

1. Container starts, uvicorn launches `backend.app.main:app`
2. FastAPI lifespan hook fires: `engine.load_data()` loads CSV (~5s), `engine.build_index()` detects pre-built indexes and loads them from disk (~30s)
3. FashionCLIP model (`patrickjohncyh/fashion-clip`, ~600 MB) downloads from HF Hub (~2-3 min on first start; re-downloads each cold start since no persistent volume)
4. **Total cold start: ~3-5 minutes**. Subsequent requests are fast.

### Free tier constraints

- 2 vCPU, 16 GB RAM — sufficient for FAISS search
- No persistent storage — model re-downloads on each restart
- Space "sleeps" after 48h inactivity; next request triggers a cold start
- 50 GB disk during build — plenty for our ~300 MB image content

---

## Large Files: Git LFS Strategy

`asos_clean.csv` (51 MB), `faiss_image_index.bin` (60 MB), `faiss_text_index.bin` (60 MB), `image_embeddings.npy` (59 MB), `text_embeddings.npy` (59 MB) are all in `.gitignore` and exceed git's 10 MB threshold.

Strategy:
1. Use a dedicated `hf-deploy` branch — large files never touch `main` or GitHub
2. `.gitattributes` tracks `*.csv`, `*.bin`, `*.npy` with Git LFS
3. Force-add ignored large files only on `hf-deploy`
4. Push `hf-deploy:main` to HF Spaces remote only
5. GitHub (`origin`) is never affected

---

## Frontend: Vercel

1. `frontend/.env.local`: `NEXT_PUBLIC_API_URL=https://parshvpatel-multimodal-search-engine.hf.space`
2. Connect GitHub repo to Vercel (free account, web UI)
3. Set `NEXT_PUBLIC_API_URL` as an environment variable in Vercel dashboard (so it persists across deployments)
4. Vercel auto-deploys on every push to `main`

CORS on the backend is already `["*"]` — no changes needed.

---

## Files Created / Modified

| File | Action | Purpose |
|------|--------|---------|
| `Dockerfile` (root) | Create | HF Spaces entry point |
| `.gitattributes` | Create | Git LFS tracking for large files |
| `frontend/.env.local` | Modify | Point frontend at HF Spaces URL |

No backend source code changes required.

---

## Success Criteria

- `GET https://parshvpatel-multimodal-search-engine.hf.space/api/v1/health` returns `{"status": "ok"}`
- `POST /api/v1/search` with `{"query": "red dress"}` returns ranked products
- Vercel frontend loads and search results display correctly
