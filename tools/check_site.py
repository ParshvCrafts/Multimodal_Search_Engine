"""Use the site the way a visitor would, in real Chrome, and report what breaks.

    py -3.11 tools/check_site.py [http://localhost:3100]

Each journey runs in its own browser context, several at a time (about a minute
in total). Needs a running frontend with the live backend awake. Exit code 1 if
any journey fails. Uses installed Chrome with a normal user agent, because the
ASOS image server refuses headless Chromium.
"""
import asyncio
import base64
import json
import re
import sys
import time
from pathlib import Path

from playwright.async_api import Page, async_playwright, expect

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3100"
BASE = URL.split("?")[0].rstrip("/")  # a protected Vercel preview needs its ?_vercel_share= link
SHOWCASE = json.loads((Path(__file__).parents[1] / "frontend/src/lib/showcase.json").read_text(encoding="utf8"))
SEARCH_API = re.compile(r"/api/v1/search")
JUMPER = "115694624"
expect.set_options(timeout=20_000)

field = lambda p: p.get_by_role("searchbox")
submit = lambda p: p.get_by_role("button", name="Search", exact=True)
cards = lambda p: p.locator("main a[href^='/products/']")
dye = lambda p: p.evaluate("document.documentElement.dataset.dye")


async def search(p: Page, text: str):
    await field(p).fill(text)
    await field(p).press("Enter")
    await expect(p.locator("main [role=status] strong")).to_be_visible()


async def jumper_file(p: Page) -> dict:
    """The jumper photo as an upload, re-encoded to JPEG by the browser."""
    url = f"https://images.asos-media.com/products/{SHOWCASE_SOURCE.split('/products/')[1]}"
    b64 = await p.evaluate("""async u => { const i = new Image(); i.crossOrigin = 'anonymous'; i.src = u; await i.decode();
        const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0);
        return c.toDataURL('image/jpeg').split(',')[1] }""", url)
    return {"name": "jumper.jpg", "mimeType": "image/jpeg", "buffer": base64.b64decode(b64)}


def _find_source(node) -> str:
    """The showcase's source photo URL (the only image that belongs to the photo searches' source)."""
    text = json.dumps(node)
    urls = [u for u in re.findall(r"https://images\.asos-media\.com/products/[^\"]+", text)]
    return next(u for u in urls if "cable" in u and "cream" in u)


SHOWCASE_SOURCE = _find_source(SHOWCASE)


async def home_examples(p: Page):
    await p.goto(BASE)
    await expect(p.get_by_text("Results for crimson evening gown")).to_be_visible()
    assert await dye(p) == "red"
    await p.get_by_role("button", name="cobalt blue dress").click()
    await expect(p.locator("html")).to_have_attribute("data-dye", "blue")
    await p.get_by_role("link", name="See all", exact=True).click()
    await expect(p).to_have_url(re.compile("q=cobalt"))
    await expect(cards(p).nth(10)).to_be_visible()


async def empty_submit_focuses(p: Page):
    await p.goto(BASE)
    await submit(p).click()
    await expect(field(p)).to_be_focused()
    assert p.url.rstrip("/") == BASE


async def text_search(p: Page):
    await p.goto(f"{BASE}/search")
    await search(p, "pinc blazr")
    await expect(p.get_by_text("Read as")).to_contain_text("pink blazer")
    assert await dye(p) == "pink"
    await search(p, "robe rouge")
    await expect(p.get_by_label("What the search understood")).to_contain_text("dresses", ignore_case=True)
    assert await dye(p) == "red"
    assert "robe%20rouge" in p.url or "robe+rouge" in p.url


async def filters_sort_count(p: Page):
    await p.goto(f"{BASE}/search?q=dress")
    await expect(cards(p).first).to_be_visible()
    await p.get_by_role("button", name="Color").click()
    await p.get_by_role("option", name="Green").click()
    await expect(p.locator("html")).to_have_attribute("data-dye", "green")
    await p.get_by_role("button", name="Price").click()
    await p.get_by_role("option", name="Under £25").click()
    await p.wait_for_function("""() => { const x = [...document.querySelectorAll('main a[href^="/products/"]')].map(a => +a.innerText.match(/£([\\d.]+)/)?.[1]);
        return x.length && x.every(v => v <= 25) }""")
    await p.get_by_label("Sort by").select_option("price_asc")
    prices = [float(re.search(r"£([\d.]+)", t)[1]) for t in await cards(p).all_inner_texts()]
    assert prices == sorted(prices), prices
    await p.get_by_role("button", name="Clear filters").click()
    await expect(p.get_by_role("button", name="Clear filters")).to_have_count(0)
    await p.get_by_label("Number of results").select_option("50")
    await expect(p.locator("main [role=status] strong")).to_have_text("50")
    await p.get_by_role("button", name="Results 41 to 50").click()
    await expect(cards(p)).to_have_count(10)
    await p.get_by_role("button", name="List", exact=True).click()
    await expect(cards(p)).to_have_count(10)


async def filter_keyboard(p: Page):
    await p.goto(f"{BASE}/search?q=coat")
    await expect(cards(p).first).to_be_visible()
    button = p.get_by_role("button", name="Category")
    await button.focus()
    await p.keyboard.press("Enter")
    await p.keyboard.press("ArrowDown")
    await p.keyboard.press("Escape")
    await expect(button).to_be_focused()
    await expect(p.get_by_role("listbox")).to_have_count(0)


async def filters_only(p: Page):
    await p.goto(f"{BASE}/search")
    await p.get_by_role("button", name="Category").click()
    await p.get_by_role("option", name="Knitwear").click()
    await expect(cards(p).first).to_be_visible()


async def photo_upload(p: Page):
    await p.goto(f"{BASE}/search")
    await p.locator("input[type=file]").set_input_files(await jumper_file(p))
    await expect(p.get_by_alt_text("Your photo: jumper.jpg")).to_be_visible()
    await submit(p).click()
    await expect(cards(p).first).to_be_visible()
    await search(p, "in green")
    await expect(p.get_by_label("What the search understood")).to_contain_text("from your photo")
    assert await dye(p) == "green"
    # Out to a product and back: same results, photo still there, no new request.
    first = await cards(p).first.get_attribute("href")
    await cards(p).first.click()
    await expect(p).to_have_url(re.compile("/products/"))
    calls = []
    p.on("request", lambda r: calls.append(r.url) if SEARCH_API.search(r.url) else None)
    await p.get_by_role("button", name="Back to results").click()
    await expect(p.get_by_alt_text("Your photo: jumper.jpg")).to_be_visible()
    assert await cards(p).first.get_attribute("href") == first
    assert not calls, calls
    await p.get_by_role("button", name="Remove photo").click()
    await expect(p.get_by_alt_text("Your photo: jumper.jpg")).to_have_count(0)


async def photo_drop_and_paste(p: Page):
    await p.goto(BASE)
    photo = await jumper_file(p)
    give = """([sel, type, b64]) => { const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
        const d = new DataTransfer(); d.items.add(new File([bytes], type + '.jpg', { type: 'image/jpeg' }));
        const el = document.querySelector(sel);
        el.dispatchEvent(type === 'drop' ? new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: d })
                                         : new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: d })) }"""
    b64 = base64.b64encode(photo["buffer"]).decode()
    await p.evaluate(give, ["form[role=search]", "drop", b64])
    await expect(p.get_by_alt_text("Your photo: drop.jpg")).to_be_visible()
    await p.evaluate(give, ["input[type=search]", "paste", b64])
    await expect(p.get_by_alt_text("Your photo: paste.jpg")).to_be_visible()
    await field(p).fill("in blue")
    await submit(p).click()
    await expect(p).to_have_url(re.compile("/search"))
    await expect(p.get_by_label("What the search understood")).to_contain_text("from your photo")


async def bad_files(p: Page):
    await p.goto(f"{BASE}/search")
    upload = p.locator("input[type=file]")
    await upload.set_input_files({"name": "notes.pdf", "mimeType": "application/pdf", "buffer": b"%PDF"})
    await expect(p.locator("main [role=alert]")).to_contain_text("not a photo")
    # Says it is an image, is not: must end in a clear message, not a hang.
    await upload.set_input_files({"name": "broken.jpg", "mimeType": "image/jpeg", "buffer": b"nope"})
    await submit(p).click()
    await expect(p.locator("main [role=alert]")).to_be_visible()


async def landing_live_demo(p: Page):
    await p.goto(BASE)
    await p.get_by_role("button", name="in green").click()
    await p.get_by_role("button", name="Run this search live").click()
    await expect(p).to_have_url(re.compile("q=in%20green"))
    await expect(p.get_by_label("What the search understood")).to_contain_text("from your photo")


async def product_page(p: Page):
    await p.goto(f"{BASE}/products/{JUMPER}")
    await expect(p.get_by_role("heading", level=1)).to_contain_text("cable")
    await p.get_by_role("button", name="Photo 2 of 4").click()
    await expect(p.get_by_role("button", name="Photo 2 of 4")).to_have_attribute("aria-pressed", "true")
    assert (await p.get_by_role("link", name="View on ASOS").get_attribute("href")).startswith("https://www.asos.com/")
    await p.get_by_role("button", name="Search with this photo").click()
    await expect(p.get_by_alt_text(f"Your photo: {JUMPER}.jpg")).to_be_visible()
    await expect(cards(p).first).to_be_visible()


async def missing_product(p: Page):
    r = await p.goto(f"{BASE}/products/999999999")
    assert r.status == 404, r.status
    r = await p.goto(f"{BASE}/no-such-page")
    assert r.status == 404, r.status
    await expect(p.locator("main a").first).to_be_visible()


async def nav_search_resets(p: Page):
    await p.goto(f"{BASE}/search?q=camel%20trench%20coat")
    await expect(cards(p).first).to_be_visible()
    await p.get_by_role("navigation").get_by_role("link", name="Search").click()
    await expect(field(p)).to_have_value("")
    await expect(cards(p)).to_have_count(0)


async def browser_back(p: Page):
    await p.goto(BASE)
    await field(p).fill("lavender jumper")
    await submit(p).click()
    await expect(cards(p).first).to_be_visible()
    await cards(p).first.click()
    await expect(p).to_have_url(re.compile("/products/"))
    await p.go_back()
    await expect(field(p)).to_have_value("lavender jumper")
    await expect(cards(p).first).to_be_visible()
    await p.go_back()
    await expect(p.get_by_role("heading", level=1)).to_contain_text("Say it.")


async def backend_down(p: Page):
    state = {"mode": "503"}

    async def handle(route):
        if state["mode"] == "503":
            await route.fulfill(status=503, json={"detail": "Search engine is loading"})
        elif state["mode"] == "offline":
            await route.abort()
        else:
            await route.continue_()

    await p.route(SEARCH_API, handle)
    await p.goto(f"{BASE}/search?q=red%20dress")
    alert = p.locator("main [role=alert]")
    await expect(alert).to_be_visible()
    state["mode"] = "offline"
    await alert.get_by_role("button", name="Try again").click()
    await expect(alert).to_be_visible()
    state["mode"] = "up"
    await alert.get_by_role("button", name="Try again").click()
    await expect(cards(p).first).to_be_visible()


async def slow_backend(p: Page):
    async def handle(route):
        await asyncio.sleep(8)
        await route.continue_()

    await p.route(SEARCH_API, handle)
    await p.goto(f"{BASE}/search?q=red%20dress")
    await expect(p.get_by_text("The free server sleeps when idle")).to_be_visible()
    await expect(cards(p).first).to_be_visible()


async def fast_typist_gets_last_answer(p: Page):
    """A slow first answer must not overwrite the newer search."""
    async def handle(route):
        if "crimson" in (route.request.post_data or ""):
            await asyncio.sleep(4)
        await route.continue_()

    await p.route(SEARCH_API, handle)
    await p.goto(f"{BASE}/search?q=crimson%20evening%20gown")
    await p.get_by_role("navigation").get_by_role("link", name="Search").click()
    await p.wait_for_timeout(5000)
    await expect(cards(p)).to_have_count(0)


async def odd_input(p: Page):
    for q in ["🧥🧥", "<img src=x onerror=alert(1)>", "%", "a" * 500, "asdkjhqwe zxcvb"]:
        await p.goto(f"{BASE}/search")
        await field(p).fill(q)
        await field(p).press("Enter")
        await expect(p.locator("main [role=status], main [role=alert]").first).to_be_visible()
        await expect(p.locator("main .skeleton")).to_have_count(0)


async def theme_persists(p: Page):
    await p.goto(BASE)
    await p.get_by_role("button", name=re.compile("theme|dark", re.I)).click()
    await expect(p.locator("html")).to_have_class(re.compile("dark"))
    await p.goto(f"{BASE}/search")
    await expect(p.locator("html")).to_have_class(re.compile("dark"))


JOURNEYS = [
    home_examples, empty_submit_focuses, text_search, filters_sort_count, filter_keyboard, filters_only,
    photo_upload, photo_drop_and_paste, bad_files, landing_live_demo, product_page, missing_product,
    nav_search_resets, browser_back, backend_down, slow_backend, fast_typist_gets_last_answer, odd_input, theme_persists,
]
# Failures a journey causes on purpose.
EXPECTED_NOISE = {
    "backend_down": r"503|ERR_FAILED|search failed", "missing_product": r"404", "bad_files": r"search failed",
}


async def main() -> int:
    started = time.time()
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(channel="chrome")
        ua = f"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/{browser.version.split('.')[0]}.0.0.0 Safari/537.36"
        slots = asyncio.Semaphore(5)

        async def run(journey):
            async with slots:
                ctx = await browser.new_context(user_agent=ua, viewport={"width": 1280, "height": 860})
                page = await ctx.new_page()
                if "?" in URL:
                    await page.goto(URL)  # sets the preview's access cookie
                noise: list[str] = []
                page.on("console", lambda m: noise.append(m.text[:200]) if m.type == "error" else None)
                page.on("pageerror", lambda e: noise.append(f"pageerror: {e}"[:200]))
                t = time.time()
                problem = None
                try:
                    await journey(page)
                except Exception as e:  # report every journey, whatever broke
                    problem = f"{type(e).__name__}: {str(e)[:500]}\n      at {page.url}"
                allowed = EXPECTED_NOISE.get(journey.__name__)
                noise = [n for n in noise if not (allowed and re.search(allowed, n))]
                if not problem and noise:
                    problem = "console errors: " + " | ".join(noise[:3])
                await ctx.close()
                print(f"{'FAIL' if problem else 'ok  '} {journey.__name__} ({time.time() - t:.1f}s)" + (f"\n      {problem}" if problem else ""), flush=True)
                return problem is None

        passed = await asyncio.gather(*(run(j) for j in JOURNEYS))
        await browser.close()
    print(f"{sum(passed)}/{len(passed)} journeys passed in {time.time() - started:.0f}s")
    return 0 if all(passed) else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
