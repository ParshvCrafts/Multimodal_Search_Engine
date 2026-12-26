"""Regression tests for bugs fixed 2026-11-20 (see docs/FEATURES.md).

Each test names the break it catches.
"""
from unittest.mock import MagicMock

import numpy as np
import pandas as pd
from fastapi.testclient import TestClient

from backend.app.config import SearchConfig
from backend.app.engine.index import DualFAISSIndex
from backend.app.engine.search_engine import ASOSSearchEngine
from backend.app.main import app
from backend.app.services import search_service


def _tiny_engine(n=3, dim=4):
    """Real engine with a 3-product catalog and real FAISS flat indexes."""
    config = SearchConfig(embedding_dim=dim)
    engine = ASOSSearchEngine(config)
    engine.metadata = pd.DataFrame({
        "sku": [str(100 + i) for i in range(n)],
        "name": [f"item {i}" for i in range(n)],
        "color_clean": ["black"] * n,
        "price": [10.0 * (i + 1) for i in range(n)],
        "primary_image_url": ["https://x/y.jpg"] * n,
        "search_text": [f"item {i}" for i in range(n)],
    })
    rng = np.random.default_rng(0)
    emb = rng.normal(size=(n, dim)).astype(np.float32)
    emb /= np.linalg.norm(emb, axis=1, keepdims=True)
    engine.image_embeddings = emb
    engine.text_embeddings = emb.copy()
    engine.dual_index = DualFAISSIndex(dim, config)
    engine.dual_index.build(emb, emb.copy())
    engine._is_ready = True
    return engine


def _client(engine):
    app.state.engine = engine
    app.state.engine_error = None
    return TestClient(app, raise_server_exceptions=False)


class TestEngineBugs:
    def test_similar_never_returns_padding_ids(self):
        # FAISS pads missing neighbours with -1; iloc[-1] silently returned the
        # last product as "similar" (and could return the source itself).
        engine = _tiny_engine(n=3)
        out = engine.search_similar("100", top_n=10)
        assert len(out) == 2
        assert "100" not in out["sku"].tolist()

    def test_fused_search_honours_zero_weight(self):
        # `weight or default` turned an explicit 0.0 into the default weight.
        engine = _tiny_engine(n=3)
        q = engine.image_embeddings[0]
        ids_img_only, scores = engine.dual_index.search_fused(q, 3, image_weight=1.0, text_weight=0.0)
        # With text weight 0, scores equal image-only RRF: 1/(60+rank).
        assert scores[0] == 1.0 / (60 + 1)


class TestServiceBugs:
    def test_missing_product_details_is_empty_not_nan_string(self):
        # str(float('nan')) == 'nan' leaked to the product page.
        detail = {"sku": "1", "name": "x", "brand": "b", "price": 1.0,
                  "product_details": float("nan"), "color_clean": float("nan")}
        pd_model = search_service._row_to_product_detail(detail)
        assert pd_model.product_details == ""
        assert pd_model.color == ""

    def test_product_detail_exposes_out_of_stock_sizes(self):
        detail = {"sku": "1", "name": "x", "brand": "b", "price": 1.0,
                  "sizes_available": ["UK 8"], "sizes_out_of_stock": "['UK 10', 'UK 12']"}
        pd_model = search_service._row_to_product_detail(detail)
        assert pd_model.sizes_out_of_stock == ["UK 10", "UK 12"]

    def test_similar_items_carry_color_gender_tags(self):
        # Frontend had to hardcode color_family/gender/style_tags as blanks.
        engine = MagicMock()
        engine.get_product_detail.return_value = {"sku": "1", "name": "s", "brand": "b", "price": 1.0}
        engine.search_similar.return_value = pd.DataFrame([{
            "sku": "2", "name": "n", "brand": "b", "price": 5.0, "color_clean": "red",
            "color_family": "red", "category": "Dresses", "gender": "Women",
            "primary_image_url": "u", "style_tags": ["boho"], "any_in_stock": False,
            "similarity_score": 0.9, "url": "https://asos/x",
        }])
        res = search_service.get_similar(engine, "1", top_n=1)
        item = res.results[0]
        assert (item.color_family, item.gender, item.style_tags, item.in_stock) == ("red", "Women", ["boho"], False)


class TestApiBugs:
    def test_blank_query_rejected(self):
        engine = MagicMock(); engine._is_ready = True
        r = _client(engine).post("/api/v1/search", json={"query": "   "})
        assert r.status_code == 422
        engine.search.assert_not_called()

    def test_oversized_upload_rejected(self):
        engine = MagicMock(); engine._is_ready = True
        big = b"\xff" * (10 * 1024 * 1024 + 1)
        r = _client(engine).post("/api/v1/search/image", files={"file": ("a.jpg", big, "image/jpeg")})
        assert r.status_code == 413
        engine.search_by_image.assert_not_called()

    def test_evaluate_rejects_huge_payload(self):
        engine = MagicMock(); engine._is_ready = True
        r = _client(engine).post("/api/v1/search/evaluate",
                                 json={"test_queries": [{"query": "x"}] * 101})
        assert r.status_code == 422

    def test_health_reports_load_failure(self):
        # A crashed background load must not look like "loading" forever.
        app.state.engine = None
        app.state.engine_error = "boom"
        r = TestClient(app, raise_server_exceptions=False).get("/api/v1/health")
        assert r.json()["status"] == "error"
        app.state.engine_error = None

    def test_cors_does_not_allow_credentials_with_wildcard(self):
        engine = MagicMock(); engine._is_ready = True
        r = _client(engine).get("/api/v1/health", headers={"Origin": "https://evil.example"})
        assert r.headers.get("access-control-allow-credentials") is None
