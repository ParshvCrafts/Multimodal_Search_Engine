"""Photo + words keeps the photo's garment type; repeated catalog entries collapse."""
import numpy as np
import pandas as pd
import pytest

from backend.app.engine.nlp import MultilingualHandler
from backend.app.engine.search_engine import ASOSSearchEngine


def engine_with_neighbours(categories):
    engine = object.__new__(ASOSSearchEngine)
    engine.metadata = pd.DataFrame({"category": categories})

    class Index:
        def search_fused(self, vec, top_k, **_):
            ids = list(range(len(categories)))[:top_k]
            return ids, [1.0] * len(ids)

    engine.dual_index = Index()
    return engine


@pytest.mark.parametrize("categories,expected", [
    (["Coats & Jackets"] * 15 + ["Trousers"] * 5, "Coats & Jackets"),
    (["Dresses"] * 11 + ["Tops"] * 9, None),   # 55%: neighbours disagree
    (["Other"] * 20, None),                    # catch-all bucket is not a garment
    ([], None),
])
def test_category_from_image_needs_agreement(categories, expected):
    assert engine_with_neighbours(categories)._category_from_image(np.zeros(4)) == expected


def test_drop_repeats_keeps_best_ranked_copy_and_other_colours():
    ranked = pd.DataFrame({
        "sku": ["a", "b", "c", "d"],
        "name": ["Anorak", "Anorak", "Anorak", "Coat"],
        "color_clean": ["green", "green", "black", "green"],
    })
    assert ASOSSearchEngine._drop_repeats(ranked)["sku"].tolist() == ["a", "c", "d"]


@pytest.mark.parametrize("query,english,translated", [
    ("robe noire", "dress black", True),
    ("schwarzes kleid", "black dress", True),
    ("falda roja", "skirt red", True),
    ("orange bikini", "orange bikini", False),
    ("red floral summer dress", "red floral summer dress", False),
])
def test_translation_flag_means_the_words_changed(query, english, translated):
    text, _, was_translated = MultilingualHandler.translate_query(query)
    assert (text, was_translated) == (english, translated)
