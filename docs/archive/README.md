# Archive ledger

Historical material, kept for provenance. Not current: status lives in `docs/FEATURES.md`, decisions in `docs/DECISIONS.md`. Root `.ignore` hides this folder from default ripgrep/Grep/Glob searches; search it explicitly when needed.

Every move from the 2026-11-20 consolidation is listed in `moves.tsv`.

| Path | What | Why archived |
|---|---|---|
| `documentation-2026-04/AGENT_CONTEXT.md` | Former `documentation/CLAUDE.md` agent context | Replaced by root `CLAUDE.md` + `docs/`; stale "deployment pending" |
| `documentation-2026-04/progress.md` | Phase 1-6 work log with 2026-04 verification list | Status moved to FEATURES.md; log kept as evidence |
| `documentation-2026-04/plan.md` | Phase plan | Stale (Railway/Render, "Phase 4 next") |
| `documentation-2026-04/flow.md`, `techstack.md` | API flow and stack | Merged into ARCHITECTURE.md (techstack had wrong libs) |
| `superpowers/specs/`, `superpowers/plans/` | Backend modularization, frontend build, integration and HF deploy specs + step plans | Work done; decisions extracted to DECISIONS.md. Frontend design spec stayed live as DESIGN_SYSTEM.md |
| `brainstorm-2026-04/` | HTML mockups from the 2026-04 design brainstorm (finals: landing-mockup-v6, search-mockup-v3, product-detail-mockup) | Design provenance |
| `notebook-outlines/` | Section headings of the EDA and preprocessing notebook parts (no content) | Outline only; content lives in `research/` notebook and PROJECT_WRITEUP sec 7 |

Deleted (recoverable from git history): `frontend/README.md` (create-next-app boilerplate), five unused create-next-app SVGs in `frontend/public/`. Branch `hf-deploy` deleted; tag `hf-deploy-final` keeps it.
