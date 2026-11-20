# Research artifacts

Where the search engine was developed before `backend/app/engine/` was extracted (D-08). Nothing in `backend/` or `frontend/` imports these.

- `ASOS_Search_Engine_v2_corrected.ipynb`: data audit, preprocessing (builds `asos_clean.csv`), EDA, engine experiments.
- `finalized_search_engine_full_script.py`: the 2,789-line monolith the backend modules were extracted from (docstrings in `engine/*.py` cite its line ranges).
- `sample.png`, `sample_2.png`: query images for the image-search demo cells.
- `ASOS_Searc_Engine_scripty.py` (gitignored, local only): owner's scratch variant of the monolith.

Run from the repo root (`python research/finalized_search_engine_full_script.py`): data paths are relative to the working directory.
