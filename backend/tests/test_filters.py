"""Filter correctness (2026-11-20). Before this, UI filters were sent as query
words that the parser mostly ignored, and size filters never matched the
catalog's "S - UK 8" style values."""
from unittest.mock import MagicMock

import pandas as pd
import pytest
from fastapi.testclient import TestClient

from backend.app.engine import reranker
from backend.app.engine.query_parser import ParsedQuery, QueryParser
from backend.app.main import app

# Every category present in asos_clean.csv with a meaningful product count.
CATALOG_CATEGORIES = [
    "Dresses", "Tops", "Coats & Jackets", "Knitwear", "Trousers", "Underwear & Loungewear",
    "Activewear", "Skirts", "Shorts", "Jeans", "Hoodies & Sweatshirts", "Accessories",
    "Swimwear", "Jewellery", "Jumpsuits & Playsuits", "Suits & Tailoring",
]


@pytest.fixture(scope="module")
def parser():
    return QueryParser()


class TestParserText:
    @pytest.mark.parametrize("q,expected", [
        ("womens dress", "Women"),   # substring match used to return Men
        ("women's coat", "Women"),
        ("women red dress", "Women"),
        ("dress for a woman", "Women"),
        ("men jacket", "Men"),
        ("mens jeans", "Men"),
        ("menswear", None),          # no false positive inside other words
        ("red dress", None),
    ])
    def test_gender(self, parser, q, expected):
        assert parser.parse(q).gender_filter == expected

    @pytest.mark.parametrize("category", CATALOG_CATEGORIES)
    def test_category_names_parse_to_themselves(self, parser, category):
        assert parser.parse(category).category_filter == category

    @pytest.mark.parametrize("q,expected", [
        ("gold necklace", "Jewellery"),   # was Accessories: hid all Jewellery products
        ("lace lingerie", "Underwear & Loungewear"),  # was a category absent from the data
    ])
    def test_category_maps_to_real_catalog_values(self, parser, q, expected):
        assert parser.parse(q).category_filter == expected


class TestSizeMatching:
    @pytest.mark.parametrize("want,have,ok", [
        ("8", ["UK 8"], True),
        ("8", ["UK 18"], False),
        ("10", ["S - UK 8-10"], True),
        ("S", ["S - UK 8"], True),
        ("S", ["XS - UK 6"], False),
        ("L", ["XL - UK 14"], False),
        ("EU 38", ["EU 38"], True),
        ("M", [], False),
    ])
    def test_size_tokens(self, want, have, ok):
        df = pd.DataFrame({"sizes_available": [have]})
        parsed = ParsedQuery(raw_query="", vibe_text="", size_filter=want)
        assert len(reranker.apply_filters(df, parsed)) == (1 if ok else 0)


class TestLockedRelaxation:
    def test_explicit_filters_are_never_relaxed(self):
        # User picked Color=red in the UI; with no red items we must return
        # nothing rather than silently showing other colours.
        df = pd.DataFrame({"color_family": ["blue", "black"], "category": ["Dresses", "Dresses"]})
        parsed = ParsedQuery(raw_query="", vibe_text="", color_filter="red")
        out = reranker.relax_and_retry(df, parsed, min_results=1, locked={"color_filter"})
        assert len(out) == 0

    def test_unlocked_filters_still_relax(self):
        df = pd.DataFrame({"color_family": ["blue", "black"], "category": ["Dresses", "Dresses"]})
        parsed = ParsedQuery(raw_query="", vibe_text="", color_filter="red")
        assert len(reranker.relax_and_retry(df, parsed, min_results=1)) == 2


class TestApiFilters:
    def test_structured_filters_reach_engine(self):
        engine = MagicMock(); engine._is_ready = True
        engine.search.return_value = pd.DataFrame()
        app.state.engine = engine
        r = TestClient(app).post("/api/v1/search", json={
            "query": "summer",
            "filters": {"gender": "Women", "category": "Skirts", "color": "red",
                        "size": "10", "price_min": 25, "price_max": 50},
        })
        assert r.status_code == 200, r.text
        sent = engine.search.call_args.kwargs["filters"]
        assert sent == {"gender": "Women", "category": "Skirts", "color": "red",
                        "size": "10", "price_min": 25.0, "price_max": 50.0}

    def test_price_range_must_be_ordered(self):
        engine = MagicMock(); engine._is_ready = True
        app.state.engine = engine
        r = TestClient(app).post("/api/v1/search", json={
            "query": "dress", "filters": {"price_min": 50, "price_max": 10}})
        assert r.status_code == 422
