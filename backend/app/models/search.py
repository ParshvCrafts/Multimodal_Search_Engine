from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator, model_validator

SortOption = Literal["relevance", "price_asc", "price_desc", "name_asc", "name_desc"]


class SearchFilters(BaseModel):
    """Explicit filters chosen in the UI. Applied exactly and never relaxed;
    they override anything the parser reads from the query text."""
    gender: Optional[Literal["Women", "Men", "Unisex"]] = None
    category: Optional[str] = Field(None, max_length=60)
    color: Optional[str] = Field(None, max_length=30)
    size: Optional[str] = Field(None, max_length=20)
    price_min: Optional[float] = Field(None, ge=0)
    price_max: Optional[float] = Field(None, ge=0)

    @model_validator(mode="after")
    def _price_order(self):
        if self.price_min is not None and self.price_max is not None and self.price_min > self.price_max:
            raise ValueError("price_min must not exceed price_max")
        return self


class SearchRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=500, description="Search query text")
    top_n: int = Field(20, ge=1, le=100, description="Number of results to return")
    sort_by: SortOption = Field("relevance", description="Sort order")
    text_weight: float = Field(0.5, ge=0.0, le=1.0, description="Text vs image weight for multimodal queries")
    # 10 MB image ~= 14M base64 chars; same cap as /search/image uploads.
    image_b64: Optional[str] = Field(None, max_length=14_000_000, description="Base64-encoded image for multimodal search")
    filters: Optional[SearchFilters] = None

    @field_validator("query")
    @classmethod
    def _query_not_blank(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("query must not be blank")
        return v


class SearchResultItem(BaseModel):
    sku: str
    name: str
    brand: str
    price: float
    color: str
    color_family: str
    category: str
    gender: str
    image_url: str
    url: Optional[str] = None
    score: float
    style_tags: list[str] = []
    in_stock: bool = True


class QueryInfo(BaseModel):
    original_query: str
    processed_query: str
    detected_language: str = "en"
    was_translated: bool = False
    was_spell_corrected: bool = False
    spell_suggestion: Optional[str] = None
    parsed_category: Optional[str] = None
    # True when the category came from the uploaded photo, not from the words.
    category_from_image: bool = False
    parsed_color: Optional[str] = None
    parsed_price_range: list[Optional[float]] = [None, None]
    parsed_gender: Optional[str] = None
    parsed_style_tags: list[str] = []
    parsed_material: Optional[str] = None
    parsed_size: Optional[str] = None
    parsed_exclusions: list[str] = []
    sort_by: str = "relevance"
    available_sorts: list[str] = []
    suggested_searches: list[str] = []


class SearchResponse(BaseModel):
    results: list[SearchResultItem]
    query_info: QueryInfo
    total: int


class EvalQuery(BaseModel):
    query: str = Field(..., min_length=1, max_length=500)
    relevant_skus: list[str] = Field(..., min_length=1, max_length=1000)


class EvaluateRequest(BaseModel):
    # Bounded: each query runs a full search, and the endpoint is unauthenticated.
    test_queries: list[EvalQuery] = Field(..., min_length=1, max_length=100)
    k_values: list[int] = Field([5, 10, 20], min_length=1, max_length=10)

    @field_validator("k_values")
    @classmethod
    def _k_in_range(cls, v: list[int]) -> list[int]:
        if any(k < 1 or k > 100 for k in v):
            raise ValueError("k_values must be between 1 and 100")
        return v
