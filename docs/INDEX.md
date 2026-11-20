# Docs index

| To... | Start at |
|---|---|
| Know what works, what's partial, what's planned | [FEATURES.md](FEATURES.md) (`grep -n '^## '`) |
| Understand why something is built a certain way | [DECISIONS.md](DECISIONS.md) |
| Find code, endpoints, pipeline, env vars | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Deploy, roll back, wake the demo | [DEPLOYMENT.md](DEPLOYMENT.md) |
| Original product requirements | [PRD.md](PRD.md) |
| Frontend colors, type, layout rules | [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) |
| Present or explain the project (interview prep) | [PROJECT_WRITEUP.md](PROJECT_WRITEUP.md) |
| See how the backend was derived from the notebook | `research/` |
| Read old plans, specs, progress logs, mockups | `docs/archive/` (ledger: [archive/README.md](archive/README.md)) |

## Where to resume
Open items, highest value first: F-06 mock fallback bug in live mode, F-05 multimodal not sent from UI, F-22 one real-engine smoke test, F-20 browser check of image search, F-21 mobile polish. Owner decisions pending: duplicate Vercel project (F-12).

## Maintenance checklist (when finishing work)
- Feature status changed? Update its `## F-NN` section with evidence and date. New feature or owner idea? Add a section (ideas go under F-30).
- Made a non-obvious choice? Add `## D-NN` to DECISIONS.md.
- Each fact lives in one file; link instead of copying. Stale doc → fix it or move it to `docs/archive/` and log it in the ledger.
- Every few months: re-run the checks in FEATURES.md header and re-date statuses.
