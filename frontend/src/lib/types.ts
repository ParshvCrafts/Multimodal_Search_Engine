export interface SearchResultItem {
  sku: string
  name: string
  brand: string
  price: number
  color: string
  color_family: string
  category: string
  gender: string
  image_url: string
  url?: string
  score: number
  style_tags: string[]
  in_stock: boolean
}

export interface QueryInfo {
  original_query: string
  processed_query: string
  detected_language: string
  was_translated: boolean
  was_spell_corrected?: boolean
  parsed_category?: string | null
  /** The category came from the uploaded photo, not from the words. */
  category_from_image?: boolean
  parsed_color?: string | null
  parsed_price_range: [number | null, number | null]
  parsed_gender?: string | null
  parsed_material?: string | null
  parsed_size?: string | null
  parsed_exclusions?: string[]
  sort_by: string
  suggested_searches: string[]
}

export interface SearchResponse {
  results: SearchResultItem[]
  query_info: QueryInfo
  total: number
}

export interface ProductDetail {
  sku: string
  name: string
  brand: string
  price: number
  color: string
  color_family: string
  category: string
  gender: string
  image_url: string
  image_urls: string[]
  url?: string
  score?: number
  style_tags: string[]
  materials: string[]
  in_stock: boolean
  available_sizes: string[]
  unavailable_sizes: string[]
  product_details?: string
}

export interface OutfitItem {
  sku: string
  name: string
  brand: string
  price: number
  color_family: string
  category: string
  image_url: string
  outfit_score?: number
}

export interface OutfitResponse {
  items: OutfitItem[]
}

/** Structured filters sent to POST /search; applied exactly by the backend. */
export interface SearchFilters {
  gender?: 'Women' | 'Men' | 'Unisex'
  category?: string
  color?: string
  size?: string
  price_min?: number
  price_max?: number
}

export type SearchMode = 'text' | 'image' | 'multimodal'

export type SortOption = 'relevance' | 'price_asc' | 'price_desc'

