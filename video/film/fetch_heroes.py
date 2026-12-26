"""Save the real search results the film uses (data/demos.json) and fetch their photos, large.

    py -3.11 video/film/fetch_heroes.py

Uses the same approved responses as the site (frontend/src/lib/showcase.json).
"""
import json
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "tools"))
from asos_photos import fetch_photos  # noqa: E402

HERE = Path(__file__).resolve().parent
show = json.loads((REPO / "frontend/src/lib/showcase.json").read_text(encoding="utf8"))
pick = {"gown": show["text"][0], "blazer": show["forgiving"][0], "robe": show["forgiving"][1], "vestido": show["forgiving"][2],
        "kleid": show["forgiving"][3], **{s["query"].split()[-1]: s for s in show["photo"]["searches"]}}
demos = {"captured": show["captured"], "source": show["photo"]["source"], "searches": pick}
(HERE / "data" / "demos.json").write_text(json.dumps(demos, indent=1, ensure_ascii=False), encoding="utf8")
urls = {r["sku"]: r["image_url"] for s in pick.values() for r in s["results"]}
urls[demos["source"]["sku"]] = demos["source"]["image_url"]
got = fetch_photos(urls, HERE / "public" / "hero", 960)
print(len(got), "of", len(urls), "photos;", {k: v["read_as"] for k, v in pick.items()})
# The uploaded photo fills the screen once, so it gets the largest rendition.
(HERE / "public" / "atlas").mkdir(exist_ok=True)
fetch_photos({"source": demos["source"]["image_url"]}, HERE / "public" / "atlas", 1920)
