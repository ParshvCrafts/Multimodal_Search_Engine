# Deployment Guide

## Endpoints

| Endpoint | URL |
|----------|-----|
| **Health check (ping this)** | `https://parshvpatel-multimodal-search-engine.hf.space/api/v1/health` |
| **Full API** | `https://parshvpatel-multimodal-search-engine.hf.space` |
| **Frontend** | `https://interlace-fashion.vercel.app` (Vercel project `interlace-multimodal-search-engine`) |
| **HF Space page** | `https://huggingface.co/spaces/ParshvPatel/Multimodal_Search_Engine` |

Health response when ready: `{"status":"ok","products":<n>,"engine_ready":true}`
Health response while loading: `{"status":"loading","products":0,"engine_ready":false}`

## Current state (verified 2026-12-25)
- HF backend: `/health` returned `{"status":"ok","products":29971,"engine_ready":true}`; `POST /api/v1/search {"query":"red dress, not black"}` returned red dresses.
- Vercel: production deploys `main` and its bundle references the `hf.space` API (live mode). The duplicate project `frontend` was deleted (its URL returned 404 on 2026-11-28).
- Branches: `main` = source of truth (GitHub). `hf-clean` = orphan deploy branch (no shared history with `main`). **Live (2026-12-25):** `hf-clean` = `hf/main` @ `4a0c537`. Rollback to the last build before this month: `git push hf 2a1d4b4:main --force`. After a push, wait for the Space API to report `RUNNING` with the new sha: the old container keeps answering during the build. Push auth: the stored git credential was rejected; the fine-grained `HF_TOKEN` in `.env` works (pass it via a one-shot `credential.helper`, never save it in git config). Old attempt `hf-deploy` was deleted; recoverable via tag `hf-deploy-final`.
- `.gitattributes` (LFS rules) belongs on `hf-clean` only; it is ignored on `main` so the tracked raw binaries there do not show as modified.
- Order: when the frontend depends on a new API field (e.g. `filters`), deploy the backend first; an old backend silently ignores unknown fields.
- Security (2026-11-20): the local `.env` `HF_TOKEN` matches the prefix of a token an April plan said was exposed and must be revoked. Rotate it at https://huggingface.co/settings/tokens and update the Space secret.

---

### Going back to the old site
The black and gold site (live until 2026-12-25) is kept as tag `site-v1-black-gold` and branch `archive/site-v1-black-gold`; do not delete either.
- **Look at it:** `git checkout site-v1-black-gold`, then run the frontend. Vercel also keeps its last production build (`interlace-multimodal-search-engine-66e2afc6o.vercel.app`).
- **Put it back online in a minute:** Vercel dashboard → project `interlace-multimodal-search-engine` → Deployments → the production deployment from commit `263f9d1` → ⋯ → Instant Rollback.
- **Put it back for good:** `git revert -m 1 5e86471` on `main` and push. The old frontend works with the current backend.

## HuggingFace Spaces Keep-Alive Policy

- **Free tier sleeps after 48 hours of inactivity** — not 1 hour as commonly assumed
- **Keep-alive pings work** (HF does not block HTTP requests), but cron-based keep-alives are not officially supported on free tier — Scheduled Jobs require Pro/Team accounts
- **Rate limit risk**: Pinging every 5 min is fine; aggressive automation (every 30s or parallel requests) can trigger HTTP 429 throttling
- **Cold start**: ~2 min to wake + app load time (your engine loads FAISS indexes on startup, expect ~3–5 min total from sleep)

### Recommendation for Presentations
Don't rely on cron jobs. Instead:
1. **10 minutes before** the presentation, open the HF Space URL in a browser — this wakes it
2. **Ping `/health`** until `engine_ready: true` before beginning
3. Keep a browser tab open during the presentation (any activity resets the 48h timer)

If you do want a cron job (e.g., GitHub Actions), ping once every 25–30 minutes — low enough to avoid throttling, sufficient to prove the space stays alive.

---

## Backend — HuggingFace Spaces Deployment

### Prerequisites
- `git lfs` installed (`git-lfs/3.7.0+`)
- HF account with a Docker Space created (Space name: `Multimodal_Search_Engine`)
- HF token with write access to the Space

### One-Time Setup

**1. Add HF remote**
```bash
git remote add hf https://huggingface.co/spaces/ParshvPatel/Multimodal_Search_Engine
```

**2. Create `.gitattributes`** (LFS tracking — required by HF for large files)
```
*.csv filter=lfs diff=lfs merge=lfs -text
*.bin filter=lfs diff=lfs merge=lfs -text
*.npy filter=lfs diff=lfs merge=lfs -text
```

**3. Create `Dockerfile`** at project root:
```dockerfile
FROM python:3.11-slim
RUN apt-get update && apt-get install -y --no-install-recommends gcc g++ libgomp1 && rm -rf /var/lib/apt/lists/*
COPY backend/requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir --upgrade -r /tmp/requirements.txt
RUN useradd -m -u 1000 user
USER user
ENV PATH="/home/user/.local/bin:$PATH"
WORKDIR /app
COPY --chown=user backend/ /app/backend/
COPY --chown=user asos_clean.csv /app/data/asos_clean.csv
COPY --chown=user asos_engine/ /app/data/asos_engine/
ENV PYTHONPATH=/app
ENV ASOS_DATA_PATH=/app/data/asos_clean.csv
ENV ASOS_PERSISTENT_DIR=/app/data/asos_engine
ENV ASOS_LOG_LEVEL=INFO
EXPOSE 7860
CMD ["uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "7860"]
```

Key notes:
- HF requires port **7860**
- HF requires a **non-root user with uid=1000**
- Pre-built FAISS indexes are baked in (no cold rebuild — saves 3–5 hours on free CPU)

**4. Create `.dockerignore`** at project root:
```
.git
docs
frontend/node_modules
frontend/.next
asos_image_cache
**/__pycache__
**/*.pyc
tests
notebooks
```

**5. Add HF frontmatter to `README.md`** (must be at the very top):
```yaml
---
title: Interlace Multimodal Fashion Search
emoji: 👗
colorFrom: purple
colorTo: pink
sdk: docker
app_port: 7860
pinned: false
---
```

### Pushing to HF (Orphan Branch Strategy)

HF rejects any commit history containing raw binary files >10MB. Use an orphan branch to push only deployment files — no history, no frontend images.

```bash
# Create orphan branch (no history)
git checkout --orphan hf-clean

# Unstage everything
git rm -rf --cached .

# Stage only what HF needs
git add .gitattributes .dockerignore Dockerfile README.md
git add backend/
git add asos_clean.csv
git add asos_engine/

# Commit
git commit -m "deploy: HuggingFace Spaces deployment"

# Push (force required because HF has a placeholder initial commit)
git push hf hf-clean:main --force

# Return to main
git stash -u
git checkout -f main
git stash drop
```

### Subsequent Updates

When backend code changes (make and commit them on `main` first):
```bash
git checkout hf-clean
git checkout main -- backend/      # copy main's backend onto the deploy branch
git commit -m "deploy: update backend"
git push hf hf-clean:main
git checkout main
```

### Rollback
- Backend: `git push hf <previous-hf-clean-commit>:main --force` (list with `git log hf-clean`), then wait for `/health` to report `engine_ready: true`.
- Frontend: Vercel dashboard → project → Deployments → previous READY deployment → "Promote to Production" (instant rollback), or `git revert` on `main` and push.

---

## Frontend — Vercel Deployment

### Prerequisites
- Vercel account connected to GitHub
- Backend deployed and URL known

### Steps

**1. Import project in Vercel**
- Go to vercel.com → New Project → Import your GitHub repo
- **Set Root Directory to `frontend`** (not the project root)
- Framework: Next.js (auto-detected)

**2. Add environment variable in Vercel dashboard**
- Settings → Environment Variables
- Name: `NEXT_PUBLIC_API_URL`
- Value: `https://parshvpatel-multimodal-search-engine.hf.space`
- Apply to: Production, Preview, Development

**3. Update `frontend/.env.local`** (for local dev pointing at deployed backend):
```
NEXT_PUBLIC_API_URL=https://parshvpatel-multimodal-search-engine.hf.space
```

**4. Deploy**
- Vercel auto-deploys on every push to `main`
- TypeScript must pass: `npx tsc --noEmit` — fix any type errors before pushing

### Redeployment

Pushing to `main` triggers automatic Vercel redeployment. No manual steps needed.

---

## Gotchas Encountered

| Problem | Fix |
|---------|-----|
| HF rejects files >10MB | Use Git LFS with `.gitattributes` |
| Raw binary blobs in git history | Orphan branch strategy — no history |
| HF Space "configuration error" | README.md must have YAML frontmatter with `sdk: docker` and `app_port: 7860` |
| Push rejected "fetch first" | HF has placeholder commit — use `--force` |
| Vercel TypeScript build fails | `ProductDetail` type requires `materials: string[]` — ensure mock data matches |
| `NEXT_PUBLIC_API_URL` is compile-time | Must be set in Vercel dashboard AND redeploy after changing |
