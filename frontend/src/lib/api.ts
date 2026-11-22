import { SearchResponse, SearchResultItem, ProductDetail, OutfitResponse, OutfitItem, SortOption, SearchFilters } from './types'
import { MOCK_PRODUCTS, MOCK_PRODUCT_DETAIL, MOCK_OUTFIT_ITEMS, MOCK_RELATED } from './mock-data'

const BASE = process.env.NEXT_PUBLIC_API_URL

function mockEnabled() { return !BASE }

export function isMockMode() {
  return mockEnabled()
}

/** Turn a failed response into a message a visitor can act on. */
async function fail(res: Response, what: string): Promise<never> {
  if (res.status === 503) {
    throw new Error('The search engine is waking up (free hosting sleeps when idle). Try again in a minute.')
  }
  let detail = ''
  try { detail = (await res.json())?.detail ?? '' } catch { /* non-JSON body */ }
  throw new Error(`${what} failed (${res.status})${typeof detail === 'string' && detail ? `: ${detail}` : ''}`)
}

/** fetch() that reports a sleeping/unreachable backend clearly instead of "Failed to fetch". */
async function request(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init)
  } catch {
    throw new Error('Cannot reach the search engine. It may be waking up; try again in a minute.')
  }
}

const EMPTY_QUERY_INFO = {
  original_query: '',
  processed_query: '',
  detected_language: 'en',
  was_translated: false,
  sort_by: 'relevance',
  suggested_searches: [],
  parsed_price_range: [null, null] as [null, null],
}

export async function searchProducts(params: {
  query?: string
  imageB64?: string
  topN: number
  sortBy: SortOption
  filters?: SearchFilters
}): Promise<SearchResponse> {
  if (mockEnabled()) {
    await new Promise(r => setTimeout(r, 400))
    const count = Math.min(params.topN, MOCK_PRODUCTS.length)
    return {
      results: MOCK_PRODUCTS.slice(0, count),
      query_info: {
        ...EMPTY_QUERY_INFO,
        original_query: params.query ?? '',
        processed_query: params.query ?? '',
        sort_by: params.sortBy,
        suggested_searches: ['black midi dress', 'floral wrap dress', 'tailored trousers'],
      },
      total: count,
    }
  }

  const body: Record<string, unknown> = {
    query: params.query ?? '',
    top_n: params.topN,
    sort_by: params.sortBy,
  }
  if (params.imageB64) body.image_b64 = params.imageB64
  if (params.filters && Object.keys(params.filters).length) body.filters = params.filters
  const res = await request(`${BASE}/api/v1/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) return fail(res, 'Search')
  return res.json()
}

/**
 * Convert any browser-supported image File to a JPEG Blob via Canvas.
 * This ensures the backend (PIL) can always decode the image, even when
 * modern browsers supply AVIF, WebP, or HEIC formats.
 */
async function convertToJpeg(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) { reject(new Error('Canvas not supported')); return }
      ctx.drawImage(img, 0, 0)
      canvas.toBlob(
        blob => blob ? resolve(blob) : reject(new Error('Canvas toBlob failed')),
        'image/jpeg',
        0.92,
      )
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Could not read that image. Try a JPEG or PNG.'))
    }
    img.src = objectUrl
  })
}

/** JPEG-encode an image file as base64 (no data-URI prefix) for multimodal search. */
export async function fileToJpegBase64(file: File): Promise<string> {
  const blob = await convertToJpeg(file)
  const buf = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  for (let i = 0; i < buf.length; i += 0x8000) {
    binary += String.fromCharCode(...buf.subarray(i, i + 0x8000))
  }
  return btoa(binary)
}

export async function searchByImage(file: File, topN: number): Promise<SearchResponse> {
  if (mockEnabled()) {
    await new Promise(r => setTimeout(r, 500))
    return {
      results: MOCK_PRODUCTS.slice(0, Math.min(topN, MOCK_PRODUCTS.length)),
      query_info: { ...EMPTY_QUERY_INFO },
      total: Math.min(topN, MOCK_PRODUCTS.length),
    }
  }
  // Convert to JPEG to guarantee PIL compatibility on the backend
  const jpegBlob = await convertToJpeg(file)
  const form = new FormData()
  form.append('file', jpegBlob, 'upload.jpg')
  const res = await request(`${BASE}/api/v1/search/image?top_n=${topN}`, { method: 'POST', body: form })
  if (!res.ok) return fail(res, 'Image search')
  return res.json()
}

// Catalog color_family values (backend lowercases them) -> swatch color.
const COLOR_FAMILY_HEX: Record<string, string> = {
  black: '#111111', white: '#f4f4f1', navy: '#1f2a44', blue: '#3b6fb6',
  red: '#c0392b', pink: '#e8a0b4', green: '#4a7c59', grey: '#8a8a8a',
  brown: '#6f4e37', beige: '#d9c7a7', yellow: '#e3c04f', orange: '#d9772b',
  purple: '#7b5ea7', burgundy: '#6d1f2e', khaki: '#8f8a5a',
}

/** Returns null for an unknown SKU (404) so the page can render notFound(). */
export async function getProduct(sku: string): Promise<ProductDetail | null> {
  if (mockEnabled()) {
    await new Promise(r => setTimeout(r, 200))
    return { ...MOCK_PRODUCT_DETAIL, sku }
  }
  const res = await request(`${BASE}/api/v1/products/${encodeURIComponent(sku)}`)
  if (res.status === 404) return null
  if (!res.ok) return fail(res, 'Product')
  const raw = await res.json()
  // Backend returns sizes_available, no available_colors array
  return {
    ...raw,
    materials: raw.materials ?? [],
    material: Array.isArray(raw.materials) && raw.materials.length > 0
      ? raw.materials.join(', ')
      : undefined,
    description: raw.product_details ?? undefined,
    product_details: raw.product_details ?? undefined,
    available_sizes: raw.sizes_available ?? [],
    unavailable_sizes: raw.sizes_out_of_stock ?? [],
    // One swatch for the product's color family; families without a single
    // color (multi, other) get no swatch rather than an empty circle.
    available_colors: raw.color && COLOR_FAMILY_HEX[raw.color_family]
      ? [{ name: raw.color, hex: COLOR_FAMILY_HEX[raw.color_family] }]
      : [],
  }
}

export async function getOutfit(sku: string): Promise<OutfitResponse> {
  if (mockEnabled()) {
    await new Promise(r => setTimeout(r, 300))
    return {
      items: MOCK_OUTFIT_ITEMS.map(p => ({
        sku: p.sku, name: p.name, brand: p.brand,
        price: p.price, category: p.category, image_url: p.image_url,
        color_family: '',
      })),
    }
  }
  const res = await request(`${BASE}/api/v1/products/${encodeURIComponent(sku)}/outfit`)
  if (!res.ok) return fail(res, 'Outfit')
  const raw = await res.json()
  // Backend returns { source, outfit: { [category]: OutfitItem[] } }
  // Flatten to a single list
  const items: OutfitItem[] = Object.values(
    raw.outfit as Record<string, OutfitItem[]>
  ).flat()
  return { items }
}

export async function getSimilar(sku: string, topN = 5): Promise<SearchResponse> {
  if (mockEnabled()) {
    await new Promise(r => setTimeout(r, 350))
    return {
      results: MOCK_RELATED,
      query_info: { ...EMPTY_QUERY_INFO },
      total: MOCK_RELATED.length,
    }
  }
  const res = await request(`${BASE}/api/v1/search/similar/${encodeURIComponent(sku)}?top_n=${topN}`)
  if (!res.ok) return fail(res, 'Similar items')
  const raw = await res.json()
  // Backend returns SimilarResponse { source, results: SimilarProductItem[], total };
  // items carry similarity_score instead of score.
  const results: SearchResultItem[] = raw.results.map((item: {
    sku: string; name: string; brand: string; price: number; color: string;
    color_family?: string; category: string; gender?: string; image_url: string;
    url?: string; style_tags?: string[]; in_stock?: boolean; similarity_score: number;
  }) => ({
    sku: item.sku,
    name: item.name,
    brand: item.brand,
    price: item.price,
    color: item.color,
    color_family: item.color_family ?? '',
    category: item.category,
    gender: item.gender ?? '',
    image_url: item.image_url,
    url: item.url,
    score: item.similarity_score,
    style_tags: item.style_tags ?? [],
    in_stock: item.in_stock ?? true,
  }))
  return { results, query_info: { ...EMPTY_QUERY_INFO }, total: raw.total }
}
