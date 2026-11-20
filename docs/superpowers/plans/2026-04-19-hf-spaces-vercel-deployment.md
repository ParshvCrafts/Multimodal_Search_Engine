# HuggingFace Spaces + Vercel Deployment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deploy the Interlace fashion search backend to HuggingFace Spaces (Docker, free CPU tier) and the Next.js frontend to Vercel (free), fully connected end-to-end.

**Architecture:** A root-level Dockerfile bakes the 51 MB CSV and 236 MB pre-built FAISS indexes directly into the Docker image — avoiding a 3-5 hour rebuild on free CPU. Large files live on a dedicated `hf-deploy` branch pushed only to the HF Spaces remote; GitHub (`origin`) is never touched. Vercel reads the HF Spaces URL via an environment variable set in its dashboard.

**Tech Stack:** Docker · Git LFS 3.7 · HuggingFace Spaces (CPU, free) · FastAPI 0.110 · Vercel (Next.js 15, free)

---

### Task 1: Revoke the exposed HF token and create a new one

**Files:** none (HuggingFace web UI only)

This step is mandatory. The token shared earlier in this conversation must be revoked immediately.

- [ ] **Step 1: Revoke the old token**

  Open https://huggingface.co/settings/tokens in your browser.
  Find the token that starts with `hf_<prefix redacted>...`, click the **trash icon** on its row, and confirm deletion.
  The old token is now invalid — it cannot be used by anyone.

- [ ] **Step 2: Create a new Write token**

  On the same Settings → Tokens page, click **"New token"**.
  - Name: `spaces-deploy`
  - Type: select **Write** (required to push code to Spaces)

  Click **"Generate a token"**. Copy the new value (starts with `hf_`).
  **Save it in Notepad right now — HuggingFace will not show it again.**

---

### Task 2: Create the root-level Dockerfile

**Files:**
- Create: `Dockerfile` (at project root, same level as `backend/` and `asos_clean.csv`)

HuggingFace Spaces requires the Dockerfile at the repository root. The existing `backend/Dockerfile` is not used here.

- [ ] **Step 1: Create `Dockerfile` at the project root**

  Create a new file named exactly `Dockerfile` (capital D, no extension) at the project root with this exact content:

  ```dockerfile
  FROM python:3.11-slim

  # System packages needed by PyTorch, FAISS, and Pillow
  RUN apt-get update && apt-get install -y --no-install-recommends \
      gcc g++ libgomp1 && \
      rm -rf /var/lib/apt/lists/*

  # Install Python dependencies as root so they are globally accessible
  COPY backend/requirements.txt /tmp/requirements.txt
  RUN pip install --no-cache-dir --upgrade -r /tmp/requirements.txt

  # HuggingFace Spaces requires a non-root user with uid=1000
  RUN useradd -m -u 1000 user
  USER user
  ENV PATH="/home/user/.local/bin:$PATH"

  WORKDIR /app

  # Copy backend Python source
  COPY --chown=user backend/ /app/backend/

  # Bake the pre-built data into the image.
  # This avoids a 3-5 hour FAISS rebuild on free CPU on every cold start.
  COPY --chown=user asos_clean.csv /app/data/asos_clean.csv
  COPY --chown=user asos_engine/ /app/data/asos_engine/

  # Tell the backend where to find its data
  ENV PYTHONPATH=/app
  ENV ASOS_DATA_PATH=/app/data/asos_clean.csv
  ENV ASOS_PERSISTENT_DIR=/app/data/asos_engine
  ENV ASOS_LOG_LEVEL=INFO

  # HuggingFace Spaces requires port 7860
  EXPOSE 7860

  CMD ["uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "7860"]
  ```

- [ ] **Step 2: Create `.dockerignore` at the project root**

  Create a new file named `.dockerignore` at the project root. This keeps the Docker build context small and fast by excluding files Docker doesn't need:

  ```dockerignore
  .git/
  docs/
  frontend/node_modules/
  frontend/.next/
  asos_image_cache/
  __pycache__/
  **/__pycache__/
  *.pyc
  .pytest_cache/
  backend/tests/
  .venv/
  *.ipynb
  .ipynb_checkpoints/
  EDA_Visualization.md
  Preprocessing.md
  README.md
  .env
  .env.local
  ```

- [ ] **Step 3: Verify both files exist**

  Run in your terminal (from the project root):
  ```bash
  ls -la Dockerfile .dockerignore
  ```
  Expected — two lines, one for each file:
  ```
  -rw-r--r-- 1 ... .dockerignore
  -rw-r--r-- 1 ... Dockerfile
  ```

---

### Task 3: Set up Git LFS and create the hf-deploy branch

**Files:**
- Create: `.gitattributes` (at project root)

`asos_clean.csv` (51 MB), and all four files inside `asos_engine/` (each ~60 MB) are in `.gitignore`. Git LFS is required for files larger than 10 MB on HuggingFace. We force-add these files **only** on a dedicated `hf-deploy` branch so GitHub is never affected.

- [ ] **Step 1: Initialize Git LFS**

  ```bash
  git lfs install
  ```
  Expected output:
  ```
  Git LFS initialized.
  ```

- [ ] **Step 2: Create `.gitattributes` to declare LFS-tracked file types**

  Create a file named `.gitattributes` at the project root:

  ```gitattributes
  *.csv filter=lfs diff=lfs merge=lfs -text
  *.bin filter=lfs diff=lfs merge=lfs -text
  *.npy filter=lfs diff=lfs merge=lfs -text
  ```

- [ ] **Step 3: Verify LFS tracking is registered**

  ```bash
  git lfs track
  ```
  Expected output:
  ```
  Listing tracked patterns
      *.csv (.gitattributes)
      *.bin (.gitattributes)
      *.npy (.gitattributes)
  ```

- [ ] **Step 4: Create the hf-deploy branch**

  ```bash
  git checkout -b hf-deploy
  ```
  Expected:
  ```
  Switched to a new branch 'hf-deploy'
  ```

- [ ] **Step 5: Stage the deployment config files**

  ```bash
  git add Dockerfile .dockerignore .gitattributes
  ```

- [ ] **Step 6: Force-add the gitignored large data files**

  ```bash
  git add -f asos_clean.csv asos_engine/
  ```
  This stages all five large files through LFS (they become LFS pointer files in git; the real data goes to LFS storage on push).

- [ ] **Step 7: Confirm everything is staged correctly**

  ```bash
  git status
  ```
  Expected output under "Changes to be committed":
  ```
  new file:   .dockerignore
  new file:   .gitattributes
  new file:   Dockerfile
  new file:   asos_clean.csv
  new file:   asos_engine/faiss_image_index.bin
  new file:   asos_engine/faiss_text_index.bin
  new file:   asos_engine/image_embeddings.npy
  new file:   asos_engine/text_embeddings.npy
  ```

- [ ] **Step 8: Commit**

  ```bash
  git commit -m "feat: HuggingFace Spaces deployment with pre-built FAISS indexes"
  ```
  Expected: a commit hash and the message are printed.

---

### Task 4: Push to HuggingFace Spaces

**Files:** none

- [ ] **Step 1: Add HuggingFace Spaces as a git remote**

  ```bash
  git remote add hf https://huggingface.co/spaces/ParshvPatel/Multimodal_Search_Engine
  ```

- [ ] **Step 2: Verify remotes**

  ```bash
  git remote -v
  ```
  Expected — you should see both `origin` and `hf`:
  ```
  hf      https://huggingface.co/spaces/ParshvPatel/Multimodal_Search_Engine (fetch)
  hf      https://huggingface.co/spaces/ParshvPatel/Multimodal_Search_Engine (push)
  origin  https://github.com/... (fetch)
  origin  https://github.com/... (push)
  ```

- [ ] **Step 3: Push to HF Spaces**

  ```bash
  git push hf hf-deploy:main
  ```

  Git will prompt for credentials:
  - **Username:** `ParshvPatel` (your HuggingFace username — exact case)
  - **Password:** paste your **new HF token** from Task 1 (the `hf_...` value you saved in Notepad)

  > **Note:** On Windows, Git may use the Windows Credential Manager and cache your credentials. If a dialog box appears asking for username/password, enter the same values.

  LFS upload progress will appear:
  ```
  Uploading LFS objects: 100% (5/5), 287 MB | X MB/s, done.
  ...
  To https://huggingface.co/spaces/ParshvPatel/Multimodal_Search_Engine
   * [new branch]      hf-deploy -> main
  ```
  **This upload is ~300 MB total. It will take several minutes depending on your internet speed.**

  > **If it stalls or errors:** Run `git push hf hf-deploy:main` again — Git LFS resumes from where it left off.

- [ ] **Step 4: Return to main branch**

  ```bash
  git checkout main
  ```
  Expected:
  ```
  Switched to branch 'main'
  ```
  Your `main` branch on GitHub still has no large files — only `hf-deploy` was pushed to HF.

---

### Task 5: Add the HF_TOKEN secret and wait for the build

**Files:** none (HuggingFace web UI)

- [ ] **Step 1: Open your Space**

  Go to: https://huggingface.co/spaces/ParshvPatel/Multimodal_Search_Engine

  You should see a build progress bar or "Building" status. The build will run automatically after the push.

- [ ] **Step 2: Add HF_TOKEN as a repository secret**

  1. Click the **Settings** tab (top of the Space page)
  2. Scroll down to **"Repository secrets"**
  3. Click **"New secret"**
  4. Fill in:
     - **Name:** `HF_TOKEN`
     - **Value:** paste your new HF token from Task 1
  5. Click **"Add secret"**

  This lets the container authenticate with HuggingFace when downloading the FashionCLIP model and avoids rate limiting.

- [ ] **Step 3: Watch the build log**

  Click the **"Logs"** button (or "Build logs" tab) on the Space page. You will see Docker build steps like:

  ```
  Step 1/12 : FROM python:3.11-slim
  Step 4/12 : RUN pip install ...        ← this takes 5-10 min (torch, faiss, etc.)
  Step 9/12 : COPY asos_clean.csv ...
  Step 10/12: COPY asos_engine/ ...
  ...
  Successfully built <hash>
  ```

  **Total build time: 10-25 minutes (first time).** Subsequent pushes are faster due to Docker layer caching.

  Wait until the Space shows a green **"Running"** indicator.

- [ ] **Step 4: Verify the backend health endpoint**

  Once "Running" appears, open a browser tab and go to:
  ```
  https://parshvpatel-multimodal-search-engine.hf.space/api/v1/health
  ```

  The engine takes 3-5 minutes to initialize after the container starts (FashionCLIP model is ~600 MB and downloads from HF Hub on each cold start). You will see one of two responses:

  **Still loading (wait a bit more):**
  ```json
  {"status": "loading", "products": 0, "engine_ready": false}
  ```

  **Fully ready ✅:**
  ```json
  {"status": "ok", "products": 46000, "engine_ready": true}
  ```

- [ ] **Step 5: Test the search API**

  Navigate to the Swagger UI:
  ```
  https://parshvpatel-multimodal-search-engine.hf.space/docs
  ```

  1. Click **`POST /api/v1/search`**
  2. Click **"Try it out"**
  3. Replace the request body with:
     ```json
     {
       "query": "red floral dress",
       "top_n": 5
     }
     ```
  4. Click **"Execute"**

  You should receive a response with 5 ranked fashion products from the ASOS catalog. ✅

---

### Task 6: Update the frontend and deploy to Vercel

**Files:**
- Verify: `frontend/src/lib/api.ts` (must use `NEXT_PUBLIC_API_URL`)

The HF Spaces URL for your backend is:
```
https://parshvpatel-multimodal-search-engine.hf.space
```

- [ ] **Step 1: Verify the frontend API client reads the env variable**

  Open `frontend/src/lib/api.ts`. Confirm it contains a line like:
  ```typescript
  const API_URL = process.env.NEXT_PUBLIC_API_URL ?? '';
  ```
  or similar. If the URL is hardcoded as `http://localhost:8000` anywhere in `api.ts`, change it to `process.env.NEXT_PUBLIC_API_URL ?? ''`.

  > The file already uses `NEXT_PUBLIC_API_URL` per the project setup — you likely do not need to change any code.

- [ ] **Step 2: Test locally against the live HF Spaces backend (optional but recommended)**

  Update `frontend/.env.local` temporarily:
  ```env
  NEXT_PUBLIC_API_URL=https://parshvpatel-multimodal-search-engine.hf.space
  ```

  Then run:
  ```bash
  cd frontend
  npm run dev
  ```

  Open http://localhost:3000 and try a search. If real products appear (not placeholder cards), the frontend correctly talks to HF Spaces. ✅

  After verifying, you can stop the dev server (`Ctrl+C`).

- [ ] **Step 3: Create a Vercel account**

  Go to https://vercel.com and click **"Sign Up"**. Choose **"Continue with GitHub"** — this automatically links your GitHub repositories.

- [ ] **Step 4: Import the GitHub repository**

  1. In the Vercel dashboard, click **"Add New..." → "Project"**
  2. Find your repository (e.g., `Asos_Engine_Project`) and click **"Import"**

- [ ] **Step 5: Configure the project settings**

  On the "Configure Project" screen:

  | Setting | Value |
  |---------|-------|
  | **Framework Preset** | Next.js (auto-detected) |
  | **Root Directory** | Click "Edit" → type `frontend` → click "Done" |
  | **Build Command** | leave as default (`next build`) |
  | **Output Directory** | leave as default |

  > Setting Root Directory to `frontend` is critical — your Next.js app lives there, not at the project root.

- [ ] **Step 6: Add the environment variable in Vercel**

  Still on the "Configure Project" screen, scroll to **"Environment Variables"**:
  - **Key:** `NEXT_PUBLIC_API_URL`
  - **Value:** `https://parshvpatel-multimodal-search-engine.hf.space`
  - Click **"Add"**

- [ ] **Step 7: Deploy**

  Click **"Deploy"**. Vercel runs `npm install` then `next build`. The build log takes about 2-3 minutes.

  When done you'll see a success screen and a URL like:
  ```
  https://asos-engine-project-abc123.vercel.app
  ```

- [ ] **Step 8: Verify the live app end-to-end**

  Open your Vercel URL in a browser. Navigate to the search page and enter a query like `"white sneakers"`. You should see real product cards with prices and images from the ASOS catalog — not placeholder mock data. ✅

  **If you see mock data instead of real products:**
  - Go to Vercel dashboard → your project → **Settings → Environment Variables**
  - Confirm `NEXT_PUBLIC_API_URL` is listed with the correct HF Spaces value
  - Go to **Deployments** → click the latest deployment → **"Redeploy"**

---

## Troubleshooting Reference

| Symptom | Likely cause | Fix |
|---------|-------------|-----|
| `COPY asos_clean.csv: file not found` in build log | Large file not staged | Re-run Task 3 Step 6: `git add -f asos_clean.csv asos_engine/` then commit again and push |
| HF build fails at pip install step | Timeout or package conflict | Check the build log for the specific error; usually re-pushing fixes a transient timeout |
| `/api/v1/health` returns `{"status":"loading"}` | Engine still initializing | Wait 3-5 min after "Running" appears; FashionCLIP model download takes time |
| `/api/v1/health` returns 404 | Wrong URL path | Ensure you're hitting `/api/v1/health` not just `/health` |
| Vercel shows mock/placeholder products | `NEXT_PUBLIC_API_URL` missing | Add it in Vercel → Settings → Environment Variables → Redeploy |
| `git push` credential prompt loops | Wrong password | Username = `ParshvPatel`; Password = the HF token (not your HF account password) |
| LFS upload stalls mid-way | Network interruption | Re-run `git push hf hf-deploy:main` — LFS resumes automatically |
| Space sleeps / slow first load | Free tier inactivity sleep | Wait 2-3 min for cold start; this is normal on free tier |
