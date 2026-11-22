"""Capture the README screenshots from the running app.

    py -3.11 tools/capture_readme_assets.py                       # live site
    py -3.11 tools/capture_readme_assets.py http://localhost:3000 # local build

Uses Playwright with the system Edge/Chrome: the ASOS image CDN rejects the
bundled headless Chromium, so product photos would not load in the shots.
Writes raw PNGs to docs/assets/raw/ (gitignored); tools/build_readme_assets.py
crops and compresses them into docs/assets/.
"""
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parents[1]
OUT = REPO / "docs" / "assets" / "raw"
BASE = (sys.argv[1] if len(sys.argv) > 1 else "https://interlace-fashion.vercel.app").rstrip("/")
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")
QUERY = "red floral summer dress"


def wait_images(page, timeout=30):
    """Wait until every visible <img> has finished loading."""
    deadline = time.time() + timeout
    while time.time() < deadline:
        pending = page.evaluate("""() => [...document.images]
            .filter(i => i.getBoundingClientRect().top < innerHeight && !i.complete).length""")
        if pending == 0:
            return
        time.sleep(0.5)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge")
        for theme in ("dark", "light"):
            ctx = browser.new_context(user_agent=UA, viewport={"width": 1440, "height": 900},
                                      device_scale_factor=2, color_scheme=theme)
            ctx.add_init_script(f"try {{ localStorage.setItem('interlace-theme', '{theme}') }} catch (e) {{}}")
            page = ctx.new_page()

            page.goto(BASE + "/", wait_until="networkidle")
            time.sleep(3)  # hero word-stagger animation
            wait_images(page)
            page.screenshot(path=OUT / f"landing-{theme}.png")

            page.goto(f"{BASE}/search?q={QUERY.replace(' ', '+')}", wait_until="networkidle")
            # Live backend may be waking from sleep: wait for result cards.
            page.wait_for_selector("a[href^='/products/']", timeout=600_000)
            time.sleep(2)
            wait_images(page)
            page.screenshot(path=OUT / f"search-{theme}.png")

            href = page.locator("a[href^='/products/']").first.get_attribute("href")
            page.goto(BASE + href, wait_until="networkidle")
            time.sleep(2)
            wait_images(page)
            page.screenshot(path=OUT / f"product-{theme}.png")
            page.mouse.wheel(0, 900)
            time.sleep(2)
            wait_images(page)
            page.screenshot(path=OUT / f"product-below-{theme}.png")
            ctx.close()
        browser.close()
    print("saved to", OUT)


if __name__ == "__main__":
    main()
