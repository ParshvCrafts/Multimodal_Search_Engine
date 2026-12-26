"""Download ASOS catalog photos as JPEG.

The CDN blocks plain HTTP clients and any "HeadlessChrome" user agent, and it
serves JPEG XL to current Chrome whatever the URL asks for, which Pillow cannot
open. So a real installed Chrome/Edge loads each photo and re-encodes it to JPEG
on a canvas, the same path the website uses for uploads.
"""
import asyncio
import base64
import re
from pathlib import Path

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36")
RENDITION_PX = {320: 317, 480: 476, 640: 634, 960: 952, 1920: 1926}
TABS = 8

TO_JPEG = """async url => {
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const bmp = await createImageBitmap(await res.blob());
  const c = new OffscreenCanvas(bmp.width, bmp.height);
  c.getContext('2d').drawImage(bmp, 0, 0);
  const buf = new Uint8Array(await (await c.convertToBlob({type: 'image/jpeg', quality: 0.92})).arrayBuffer());
  let s = '';
  for (let i = 0; i < buf.length; i += 32768) s += String.fromCharCode(...buf.subarray(i, i + 32768));
  return btoa(s);
}"""


def rendition(url: str, width: int) -> str:
    return re.sub(r"\?.*$", "", url) + f"?$n_{width}w$&wid={RENDITION_PX[width]}&fit=constrain"


async def _fetch(todo: dict, out: Path, width: int, failures: dict) -> None:
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        browser = None
        for channel in ("chrome", "msedge"):
            try:
                browser = await p.chromium.launch(channel=channel)
                break
            except Exception:
                continue
        if browser is None:
            raise RuntimeError("Needs an installed Chrome or Edge (the CDN blocks bundled Chromium).")
        context = await browser.new_context(user_agent=UA)
        queue = list(todo.items())

        async def worker():
            page = await context.new_page()
            while queue:
                sku, url = queue.pop()
                for attempt in range(3):
                    try:
                        data = await page.evaluate(TO_JPEG, rendition(url, width))
                        (out / f"{sku}.jpg").write_bytes(base64.b64decode(data))
                        failures.pop(sku, None)
                        break
                    except Exception as exc:
                        failures[sku] = str(exc).splitlines()[0]
                        await asyncio.sleep(1.5 * (attempt + 1))

        await asyncio.gather(*[worker() for _ in range(min(TABS, len(queue)))])
        await browser.close()


def fetch_photos(urls_by_sku: dict, out_dir, width: int = 480) -> dict:
    """Return {sku: Path}; photos already in out_dir are reused, failures are reported and skipped."""
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    todo = {s: u for s, u in urls_by_sku.items() if not (out / f"{s}.jpg").exists()}
    failures: dict = {}
    if todo:
        asyncio.run(_fetch(todo, out, width, failures))
    for sku, reason in failures.items():
        print(f"  photo {sku} skipped: {reason}")
    return {s: out / f"{s}.jpg" for s in urls_by_sku if (out / f"{s}.jpg").exists()}
