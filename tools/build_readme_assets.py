"""Build the README images from raw captures and benchmark results.

    py -3.11 tools/capture_readme_assets.py   # raw screenshots -> docs/assets/raw/
    py -3.11 tools/benchmark.py               # -> docs/benchmark/results.json
    py -3.11 tools/build_readme_assets.py     # -> docs/assets/*.jpg|png

Screenshots are 2880x1800 (1440x900 at 2x).
"""
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from PIL import Image, ImageDraw, ImageFont, ImageFilter  # noqa: E402

REPO = Path(__file__).resolve().parents[1]
RAW = REPO / "docs" / "assets" / "raw"
OUT = REPO / "docs" / "assets"
RESULTS = json.loads((REPO / "docs" / "benchmark" / "results.json").read_text())


def save_jpg(img, name, width=1600):
    img = img.convert("RGB")
    if img.width > width:
        img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
    img.save(OUT / name, quality=84, optimize=True, progressive=True)


def screenshots():
    for theme in ("dark", "light"):
        # Search page: heading, query, filters and the first row of results.
        s = Image.open(RAW / f"search-{theme}.png")
        save_jpg(s.crop((0, 200, 2880, 1765)), f"search-{theme}.jpg")
    # Product page and its outfit section (dark only; both have solid backgrounds).
    p = Image.open(RAW / "product-dark.png")
    save_jpg(p.crop((0, 150, 2880, 1800)), "product-dark.jpg", width=1200)
    b = Image.open(RAW / "product-below-dark.png")
    save_jpg(b.crop((0, 700, 1750, 1760)), "outfit-dark.jpg", width=1200)


# Validated categorical slots 1-3 (dataviz reference palette), per mode.
THEMES = {
    "light": dict(surface="#fcfcfb", ink="#0b0b0b", ink2="#52514e", muted="#898781",
                  grid="#e6e5e1", series=["#2a78d6", "#eb6834", "#1baf7a"]),
    "dark": dict(surface="#1a1a19", ink="#f0efec", ink2="#c3c2b7", muted="#898781",
                 grid="#2e2e2c", series=["#3987e5", "#d95926", "#199e70"]),
}


def chart():
    grid, para = RESULTS["text_grid"], RESULTS["text_paraphrase"]
    groups = [f"Literal queries\n(\"black skirt\", n={grid['n_queries']})",
              f"Paraphrased queries\n(\"crimson evening gown\", n={para['n_queries']})"]
    systems = [("bm25", "BM25 only"), ("dense", "FashionCLIP only"), ("full", "Full pipeline")]
    for mode, t in THEMES.items():
        fig, ax = plt.subplots(figsize=(8, 4.2), dpi=200)
        fig.patch.set_facecolor(t["surface"])
        ax.set_facecolor(t["surface"])
        width = 0.26
        for i, (key, label) in enumerate(systems):
            vals = [grid["precision_at_10"][key], para["precision_at_10"][key]]
            xs = [g + (i - 1) * (width + 0.02) for g in range(len(groups))]
            bars = ax.bar(xs, vals, width, color=t["series"][i], label=label, zorder=3)
            for x, v in zip(xs, vals):
                ax.text(x, v + 0.02, f"{v:.2f}", ha="center", va="bottom",
                        fontsize=9, color=t["ink"], zorder=4)
            for bar in bars:
                bar.set_edgecolor(t["surface"])
                bar.set_linewidth(1)
        ax.set_xticks(range(len(groups)), groups, fontsize=9.5, color=t["ink2"])
        ax.set_ylim(0, 1.12)
        ax.set_yticks([0, 0.25, 0.5, 0.75, 1.0])
        ax.tick_params(axis="y", colors=t["muted"], labelsize=8.5, length=0)
        ax.tick_params(axis="x", length=0)
        ax.grid(axis="y", color=t["grid"], linewidth=0.8, zorder=0)
        for spine in ax.spines.values():
            spine.set_visible(False)
        ax.set_title("Precision@10: share of top-10 results with the requested category and color",
                     fontsize=10, color=t["ink"], loc="left", pad=28)
        leg = ax.legend(loc="upper left", bbox_to_anchor=(0, 1.11), ncol=3, frameon=False,
                        fontsize=9, handlelength=1, handleheight=1)
        for txt in leg.get_texts():
            txt.set_color(t["ink2"])
        fig.tight_layout()
        fig.savefig(OUT / f"benchmark-text-{mode}.png", facecolor=t["surface"])
        plt.close(fig)


def font(size, serif=False):
    names = (["georgia.ttf", "Georgia.ttf"] if serif else ["segoeui.ttf", "arial.ttf"])
    for n in names:
        try:
            return ImageFont.truetype(n, size)
        except OSError:
            continue
    return ImageFont.load_default()


def social_preview():
    W, H = 1280, 640
    bg = (8, 8, 8)
    canvas = Image.new("RGB", (W, H), bg)
    # Right side: real search results from the live app, faded into the background.
    # First three result cards only, so the strip stays clear of the text column.
    shot = Image.open(RAW / "search-dark.png").crop((100, 880, 1700, 1780))
    shot = shot.resize((640, round(shot.height * 640 / shot.width)), Image.LANCZOS)
    y0 = (H - shot.height) // 2
    mask = Image.new("L", shot.size, 255)
    md = ImageDraw.Draw(mask)
    fade = 60
    for x in range(fade):
        md.line([(x, 0), (x, shot.height)], fill=int(255 * x / fade))
    for y in range(40):
        a = int(255 * y / 40)
        md.line([(fade, y), (shot.width, y)], fill=a)
        md.line([(fade, shot.height - 1 - y), (shot.width, shot.height - 1 - y)], fill=a)
    mask = mask.filter(ImageFilter.GaussianBlur(6))
    canvas.paste(shot, (W - shot.width - 24, y0), mask)

    d = ImageDraw.Draw(canvas)
    gold, ink, ink2 = (201, 169, 110), (240, 237, 230), (170, 166, 158)
    d.text((64, 150), "I N T E R L A C E", font=font(22), fill=gold)
    d.text((60, 196), "Multimodal", font=font(64, serif=True), fill=ink)
    d.text((60, 270), "fashion search", font=font(64, serif=True), fill=ink)
    lines = ["Search by text, image, or both",
             "over 29,971 ASOS products.",
             "FashionCLIP + FAISS + BM25, reranked."]
    for i, line in enumerate(lines):
        d.text((64, 378 + i * 34), line, font=font(22), fill=ink2)
    d.text((64, 520), "FastAPI  ·  Next.js  ·  live demo", font=font(18), fill=gold)
    canvas.save(OUT / "social-preview.png", optimize=True)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    screenshots()
    chart()
    social_preview()
    for f in sorted(OUT.glob("*.*")):
        print(f"{f.name:28s} {f.stat().st_size / 1024:7.0f} KB  {Image.open(f).size}")
