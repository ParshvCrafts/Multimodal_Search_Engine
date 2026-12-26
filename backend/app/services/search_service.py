import ast
import base64
import io
import logging
from typing import Optional

import numpy as np
import pandas as pd
from PIL import Image

from backend.app.engine.search_engine import ASOSSearchEngine
from backend.app.exceptions import SKUNotFoundError, InvalidQueryError
from backend.app.models.search import SearchRequest, SearchResponse, SearchResultItem, QueryInfo
from backend.app.models.product import ProductDetail, OutfitResponse, OutfitItem, SimilarProductItem, SimilarResponse

logger = logging.getLogger(__name__)


def decode_image(
    image_b64: Optional[str] = None,
    image_bytes: Optional[bytes] = None,
) -> Optional[Image.Image]:
    """Decode a base64 string or raw bytes into a PIL Image.

    Raises InvalidQueryError if decoding fails.
    Returns None when neither argument is provided.
    """
    if image_b64 is None and image_bytes is None:
        return None

    try:
        if image_b64 is not None:
            # Strip optional data-URI prefix (e.g. "data:image/jpeg;base64,")
            if "," in image_b64:
                image_b64 = image_b64.split(",", 1)[1]
            raw = base64.b64decode(image_b64)
        else:
            raw = image_bytes  # type: ignore[assignment]

        return Image.open(io.BytesIO(raw)).convert("RGB")
    except Exception as exc:
        raise InvalidQueryError(f"Could not decode image: {exc}") from exc


def _as_str(value) -> str:
    """str() that maps missing values (None/NaN) to "" instead of "nan"."""
    if value is None:
        return ""
    try:
        if pd.isna(value):
            return ""
    except (TypeError, ValueError):  # list-like values
        pass
    return str(value)


def _as_str_list(value) -> list[str]:
    """Normalise a list column (real list, or a stringified list from CSV) to list[str]."""
    if isinstance(value, (list, tuple)):
        return [str(v) for v in value]
    if isinstance(value, str) and value:
        try:
            parsed = ast.literal_eval(value)
        except (ValueError, SyntaxError):
            return [value]
        return [str(v) for v in parsed] if isinstance(parsed, (list, tuple)) else [value]
    return []


def _score(row: pd.Series) -> float:
    """Prefer hybrid_score, then rrf_score, then score; skip missing/NaN."""
    for col in ("hybrid_score", "rrf_score", "score"):
        raw = row.get(col)
        try:
            val = float(raw)
        except (TypeError, ValueError):
            continue
        if not np.isnan(val):
            return val
    return 0.0


def _row_to_search_item(row: pd.Series) -> SearchResultItem:
    """Convert a single DataFrame row to a SearchResultItem."""
    return SearchResultItem(
        sku=str(row["sku"]),
        name=_as_str(row["name"]),
        brand=_as_str(row["brand"]),
        price=float(row["price"]),
        color=_as_str(row.get("color_clean")),
        color_family=_as_str(row.get("color_family")),
        category=_as_str(row.get("category")),
        gender=_as_str(row.get("gender")),
        image_url=_as_str(row.get("primary_image_url")),
        url=_as_str(row.get("url")),
        score=_score(row),
        style_tags=_as_str_list(row.get("style_tags")),
        in_stock=bool(row.get("any_in_stock", True)),
    )


def _row_to_product_detail(detail: dict) -> ProductDetail:
    """Convert a product detail dict (from engine.get_product_detail) to ProductDetail."""
    return ProductDetail(
        sku=str(detail["sku"]),
        name=_as_str(detail.get("name")),
        brand=_as_str(detail.get("brand")),
        price=float(detail.get("price", 0.0)),
        color=_as_str(detail.get("color_clean")),
        color_family=_as_str(detail.get("color_family")),
        category=_as_str(detail.get("category")),
        gender=_as_str(detail.get("gender")),
        image_url=_as_str(detail.get("primary_image_url")),
        url=_as_str(detail.get("url")),
        image_urls=_as_str_list(detail.get("image_urls")),
        style_tags=_as_str_list(detail.get("style_tags")),
        materials=_as_str_list(detail.get("materials")),
        sizes_available=_as_str_list(detail.get("sizes_available")),
        sizes_out_of_stock=_as_str_list(detail.get("sizes_out_of_stock")),
        product_details=_as_str(detail.get("product_details")),
        in_stock=bool(detail.get("any_in_stock", True)),
    )


def search(engine: ASOSSearchEngine, request: SearchRequest) -> SearchResponse:
    """Execute a text (or multimodal) search and return a SearchResponse.

    Decodes the optional base64 image, calls the engine, converts the
    resulting DataFrame, and wraps query metadata into the response.
    """
    query_image: Optional[Image.Image] = None
    if request.image_b64:
        query_image = decode_image(image_b64=request.image_b64)

    results_df: pd.DataFrame = engine.search(
        query=request.query,
        query_image=query_image,
        top_n=request.top_n,
        text_weight=request.text_weight,
        sort_by=request.sort_by,
        filters=request.filters.model_dump(exclude_none=True) if request.filters else None,
    )

    items = [_row_to_search_item(row) for _, row in results_df.iterrows()]

    # Extract query_info dict attached by the engine
    raw_qi: dict = results_df.attrs.get("query_info", {})
    query_info = QueryInfo(
        original_query=str(raw_qi.get("original_query", request.query)),
        processed_query=str(raw_qi.get("processed_query", request.query)),
        detected_language=str(raw_qi.get("detected_language", "en")),
        was_translated=bool(raw_qi.get("was_translated", False)),
        was_spell_corrected=bool(raw_qi.get("was_spell_corrected", False)),
        spell_suggestion=raw_qi.get("spell_suggestion"),
        parsed_category=raw_qi.get("parsed_category"),
        category_from_image=bool(raw_qi.get("category_from_image", False)),
        parsed_color=raw_qi.get("parsed_color"),
        parsed_price_range=list(raw_qi.get("parsed_price_range", [None, None])),
        parsed_gender=raw_qi.get("parsed_gender"),
        parsed_style_tags=list(raw_qi.get("parsed_style_tags", [])),
        parsed_material=raw_qi.get("parsed_material"),
        parsed_size=raw_qi.get("parsed_size"),
        parsed_exclusions=list(raw_qi.get("parsed_exclusions", [])),
        sort_by=str(raw_qi.get("sort_by", request.sort_by)),
        available_sorts=list(raw_qi.get("available_sorts", [])),
        suggested_searches=list(raw_qi.get("suggested_searches", [])),
    )

    return SearchResponse(results=items, query_info=query_info, total=len(items))


def search_by_image(
    engine: ASOSSearchEngine,
    image: Image.Image,
    top_n: int = 20,
) -> SearchResponse:
    """Execute a pure image search and return a SearchResponse.

    A minimal QueryInfo is generated because there is no text query to parse.
    """
    results_df: pd.DataFrame = engine.search_by_image(image=image, top_n=top_n)

    items = [_row_to_search_item(row) for _, row in results_df.iterrows()]

    query_info = QueryInfo(
        original_query="",
        processed_query="",
    )

    return SearchResponse(results=items, query_info=query_info, total=len(items))


def get_product_detail(engine: ASOSSearchEngine, sku: str) -> ProductDetail:
    """Fetch and return full product detail for a single SKU.

    Raises SKUNotFoundError when the SKU does not exist in the catalogue.
    """
    detail = engine.get_product_detail(sku)
    if detail is None:
        raise SKUNotFoundError(sku)

    return _row_to_product_detail(detail)


def get_similar(
    engine: ASOSSearchEngine,
    sku: str,
    top_n: int = 10,
) -> SimilarResponse:
    """Return similar products for a given SKU.

    Raises SKUNotFoundError when the source SKU does not exist.
    """
    source_detail = engine.get_product_detail(sku)
    if source_detail is None:
        raise SKUNotFoundError(sku)

    source = _row_to_product_detail(source_detail)

    results_df: pd.DataFrame = engine.search_similar(sku=sku, top_n=top_n)

    similar_items = []
    for _, row in results_df.iterrows():
        similar_items.append(
            SimilarProductItem(
                sku=str(row["sku"]),
                name=_as_str(row.get("name")),
                brand=_as_str(row.get("brand")),
                price=float(row.get("price", 0.0)),
                color=_as_str(row.get("color_clean")),
                color_family=_as_str(row.get("color_family")),
                category=_as_str(row.get("category")),
                gender=_as_str(row.get("gender")),
                image_url=_as_str(row.get("primary_image_url")),
                url=_as_str(row.get("url")),
                style_tags=_as_str_list(row.get("style_tags")),
                in_stock=bool(row.get("any_in_stock", True)),
                similarity_score=float(row.get("similarity_score", 0.0)),
            )
        )

    return SimilarResponse(source=source, results=similar_items, total=len(similar_items))


def get_outfit(
    engine: ASOSSearchEngine,
    sku: str,
    n_per_category: int = 3,
) -> OutfitResponse:
    """Return an outfit recommendation for a given SKU.

    Raises SKUNotFoundError when the source SKU does not exist.
    """
    source_detail = engine.get_product_detail(sku)
    if source_detail is None:
        raise SKUNotFoundError(sku)

    source = _row_to_product_detail(source_detail)

    outfit_dict: dict[str, pd.DataFrame] = engine.complete_the_look(
        sku=sku, n_per_category=n_per_category
    )

    outfit: dict[str, list[OutfitItem]] = {}
    for category, df in outfit_dict.items():
        category_items = []
        for _, row in df.iterrows():
            category_items.append(
                OutfitItem(
                    sku=str(row["sku"]),
                    name=_as_str(row.get("name")),
                    brand=_as_str(row.get("brand")),
                    price=float(row.get("price", 0.0)),
                    color_family=_as_str(row.get("color_family")),
                    category=_as_str(row.get("category")),
                    image_url=_as_str(row.get("primary_image_url")),
                    outfit_score=float(row.get("outfit_score", 0.0)),
                )
            )
        outfit[category] = category_items

    return OutfitResponse(source=source, outfit=outfit)
