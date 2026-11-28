# Docs index

| To... | Start at |
|---|---|
| Know what works, what's partial, what's planned | [FEATURES.md](FEATURES.md) (`grep -n '^## '`) |
| Understand why something is built a certain way | [DECISIONS.md](DECISIONS.md) |
| Find code, endpoints, pipeline, env vars | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Deploy, roll back, wake the demo | [DEPLOYMENT.md](DEPLOYMENT.md) |
| Original product requirements | [PRD.md](PRD.md) |
| Frontend colors, type, layout rules | [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) |
| See measured retrieval quality and how it is computed | [BENCHMARK.md](BENCHMARK.md) |
| Present or explain the project (interview prep) | [PROJECT_WRITEUP.md](PROJECT_WRITEUP.md) |
| See how the backend was derived from the notebook | `research/` (earlier notebook versions: `research/notebook-history/`) |
| Read old plans, specs, progress logs, mockups | `docs/archive/` (ledger: [archive/README.md](archive/README.md)) |

## Where to resume
**First, two pending deploys** (DEPLOYMENT.md "Current state"): push `hf-clean` (live filters are broken until then, F-03), then merge `chore/repo-cleanup` into `main`. Open items: F-20 browser check of image-only upload, F-23 page transitions, F-24 wishlist idea, F-30 future ideas (a human-labeled or held-out query set is the highest-value next step; the metadata-label benchmark exists, see BENCHMARK.md). Owner action pending: rotate the HuggingFace token (see DEPLOYMENT.md).

## Maintenance checklist (when finishing work)
- Feature status changed? Update its `## F-NN` section with evidence and date. New feature or owner idea? Add a section (ideas go under F-30).
- Made a non-obvious choice? Add `## D-NN` to DECISIONS.md.
- Each fact lives in one file; link instead of copying. Stale doc → fix it or move it to `docs/archive/` and log it in the ledger.
- Every few months: re-run the checks in FEATURES.md header and re-date statuses.
