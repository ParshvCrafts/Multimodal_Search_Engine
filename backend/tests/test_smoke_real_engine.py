"""End-to-end smoke test against the real catalog, FAISS indexes and FashionCLIP.

Opt-in (needs asos_clean.csv, asos_engine/ and the model, ~1-3 min):
    ASOS_SMOKE=1 py -3.11 -m pytest backend/tests/test_smoke_real_engine.py -q
"""
import base64
import os
import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

pytestmark = pytest.mark.skipif(os.environ.get("ASOS_SMOKE") != "1", reason="set ASOS_SMOKE=1")

REPO = Path(__file__).resolve().parents[2]
SAMPLE_IMAGE = REPO / "research" / "sample.png"


@pytest.fixture(scope="module")
def client():
    from backend.app.main import app
    with TestClient(app) as c:  # runs the real lifespan (background engine load)
        assert c.get("/api/v1/health").json()["status"] in ("loading", "ok")
        deadline = time.time() + 900
        while time.time() < deadline:
            health = c.get("/api/v1/health").json()
            if health["engine_ready"] or health["status"] == "error":
                break
            time.sleep(2)
        assert health["status"] == "ok", health
        assert health["products"] > 1000
        yield c


def test_text_search_respects_parsed_color_and_category(client):
    r = client.post("/api/v1/search", json={"query": "red dress", "top_n": 10})
    assert r.status_code == 200
    body = r.json()
    assert body["total"] == 10
    assert body["query_info"]["parsed_color"] == "red"
    assert all(item["color_family"] == "red" for item in body["results"])
    assert all(item["category"] == "Dresses" for item in body["results"])


def test_product_outfit_and_similar_for_a_real_sku(client):
    sku = client.post("/api/v1/search", json={"query": "black jeans", "top_n": 1}).json()["results"][0]["sku"]
    detail = client.get(f"/api/v1/products/{sku}")
    assert detail.status_code == 200 and detail.json()["sku"] == sku

    similar = client.get(f"/api/v1/search/similar/{sku}?top_n=5").json()
    skus = [i["sku"] for i in similar["results"]]
    assert len(skus) == 5 and sku not in skus and len(set(skus)) == 5

    outfit = client.get(f"/api/v1/products/{sku}/outfit").json()["outfit"]
    assert outfit and "Jeans" not in outfit  # complementary categories only


def test_unknown_sku_is_404(client):
    assert client.get("/api/v1/products/does-not-exist").status_code == 404


def test_image_and_multimodal_search(client):
    data = SAMPLE_IMAGE.read_bytes()
    r = client.post("/api/v1/search/image?top_n=5", files={"file": ("s.png", data, "image/png")})
    assert r.status_code == 200 and r.json()["total"] == 5

    b64 = base64.b64encode(data).decode()
    r = client.post("/api/v1/search", json={"query": "dress", "image_b64": b64, "top_n": 5})
    assert r.status_code == 200 and r.json()["total"] == 5


def test_structured_filters_are_exact(client):
    from backend.app.engine.reranker import size_matches
    r = client.post("/api/v1/search", json={
        "query": "summer", "top_n": 20,
        "filters": {"category": "Skirts", "color": "black", "price_max": 50},
    })
    assert r.status_code == 200
    items = r.json()["results"]
    assert items, "expected some black skirts under 50"
    assert all(i["category"] == "Skirts" and i["color_family"] == "black" and i["price"] <= 50 for i in items)

    sku = items[0]["sku"]
    sizes = client.get(f"/api/v1/products/{sku}").json()["sizes_available"]
    assert sizes
    r = client.post("/api/v1/search", json={"query": "skirt", "filters": {"category": "Skirts", "size": "8"}})
    for item in r.json()["results"][:5]:
        detail = client.get(f"/api/v1/products/{item['sku']}").json()
        assert size_matches("8", detail["sizes_available"])
