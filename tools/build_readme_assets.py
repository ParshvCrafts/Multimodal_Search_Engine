"""Draw the README benchmark charts from the measured results.

    py -3.11 tools/benchmark.py             # -> docs/benchmark/results.json
    py -3.11 tools/build_readme_assets.py   # -> docs/assets/benchmark-text-*.png

Screenshots and the link preview come from tools/capture_readme_assets.py.
"""
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

REPO = Path(__file__).resolve().parents[1]
OUT = REPO / "docs" / "assets"
RESULTS = json.loads((REPO / "docs" / "benchmark" / "results.json").read_text())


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


if __name__ == "__main__":
    chart()
