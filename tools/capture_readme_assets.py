"""Make the README screenshots and the link-preview image from the running app.

    py -3.11 tools/capture_readme_assets.py                       # live site
    py -3.11 tools/capture_readme_assets.py http://localhost:3100 # local build

Writes docs/assets/*.jpg and frontend/src/app/opengraph-image.jpg. Uses
installed Chrome with a normal user agent: the ASOS image server refuses the
bundled headless Chromium. Only searches from frontend/src/lib/showcase.json are
shown, because their results were checked by eye (docs/DECISIONS.md, D-30).
"""
import io
import json
import re
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import Page, sync_playwright

REPO = Path(__file__).resolve().parents[1]
OUT = REPO / "docs" / "assets"
SHOWCASE = json.loads((REPO / "frontend/src/lib/showcase.json").read_text(encoding="utf8"))
BASE = (sys.argv[1] if len(sys.argv) > 1 else "https://interlace-fashion.vercel.app").rstrip("/")
PRODUCT = "121413452"  # satin maxi dress in sage green
RESULTS = "main a[href^='/products/']"


def save(page: Page, path: Path, width: int) -> None:
    """Screenshot what is on screen once its photos are in, as a compressed JPEG."""
    page.wait_for_function("""() => [...document.images].filter(i => i.getBoundingClientRect().top < innerHeight)
        .every(i => i.complete && i.naturalWidth)""", timeout=60_000)
    page.wait_for_timeout(1200)  # entrance animation and colour fade
    img = Image.open(io.BytesIO(page.screenshot())).convert("RGB")
    img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
    img.save(path, quality=86, optimize=True, progressive=True)
    print(f"{path.relative_to(REPO)}  {img.size}  {path.stat().st_size // 1024} KB")


# One result from each showcase search, so the row shows five colours at once.
PREVIEW = """<!doctype html><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&display=block">
<style>
* { margin: 0; box-sizing: border-box }
body { width: 100vw; height: 100vh; overflow: hidden; background: #eceeed; color: #16181b; font-family: Archivo; padding: 46px 48px 0; display: flex; flex-direction: column }
h1 { font-size: 104px; font-weight: 700; font-stretch: 116%%; letter-spacing: -.05em; line-height: .95; white-space: nowrap }
.line { display: flex; justify-content: space-between; align-items: baseline; margin: 20px 0 30px; font-size: 27px; font-weight: 500 }
.line b { font-weight: 700; font-stretch: 116%%; letter-spacing: -.03em }
.row { flex: 1; display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px }
.row div { overflow: hidden; border-radius: 6px 6px 0 0; border-top: 8px solid var(--c) }
.row img { width: 100%%; height: 100%%; object-fit: cover; object-position: 50%% 0; display: block }
</style><h1>Say it. Show it. Find it.</h1>
<p class="line"><span>Search 29,971 ASOS products with words, a photo, or both</span><b>Interlace</b></p><div class="row">%s</div>"""
DYES = {"red": "#b8142c", "blue": "#1c54c8", "green": "#0b6b46", "beige": "#c39e6b", "brown": "#c39e6b", "purple": "#6847ad", "pink": "#cf1f74"}


def link_preview(ctx) -> None:
    cells = "".join(
        f'<div style="--c:{DYES[s["color"]]}"><img src="{s["results"][PREVIEW_PICK.get(s["query"], 0)]["image_url"]}"></div>'
        for s in SHOWCASE["text"])
    page = ctx.new_page()
    for size, path in (((1280, 640), OUT / "social-preview.jpg"), ((1200, 630), REPO / "frontend/src/app/opengraph-image.jpg")):
        page.set_viewport_size({"width": size[0], "height": size[1]})
        page.set_content(PREVIEW % cells, wait_until="networkidle")
        page.evaluate("document.fonts.ready")
        save(page, path, size[0])
    page.close()


# Which result of a search to show in the link preview; the first if missing.
PREVIEW_PICK = {"cobalt blue dress": 4, "emerald satin maxi dress": 4}


def main() -> None:
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome")
        ua = (f"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) "
              f"Chrome/{browser.version.split('.')[0]}.0.0.0 Safari/537.36")

        def context(theme: str):
            ctx = browser.new_context(user_agent=ua, viewport={"width": 1440, "height": 900}, device_scale_factor=2)
            ctx.add_init_script(f"localStorage.setItem('interlace-theme', '{theme}')")
            return ctx

        for theme, query in (("light", "crimson evening gown"), ("dark", "emerald satin maxi dress")):
            ctx = context(theme)
            page = ctx.new_page()
            page.goto(BASE)
            page.get_by_role("button", name=query).click()
            save(page, OUT / f"home-{theme}.jpg", 1600)
            page.goto(f"{BASE}/search?q={query.replace(' ', '%20')}")
            page.wait_for_selector(RESULTS, timeout=600_000)  # the backend may be waking up
            save(page, OUT / f"search-{theme}.jpg", 1200)
            ctx.close()

        ctx = context("light")
        page = ctx.new_page()
        page.goto(BASE)
        page.get_by_role("button", name="Run this search live").click()
        page.wait_for_url(re.compile("/search"))
        page.wait_for_selector(RESULTS, timeout=600_000)
        page.mouse.move(0, 0)
        save(page, OUT / "photo-and-words.jpg", 1200)
        page.goto(f"{BASE}/products/{PRODUCT}")
        save(page, OUT / "product.jpg", 1200)
        link_preview(ctx)
        browser.close()


if __name__ == "__main__":
    main()
