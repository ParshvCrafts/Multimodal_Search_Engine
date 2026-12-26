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
    throw new Error('The search engine is waking up. Its free server sleeps when idle and takes 3 to 5 minutes to start. Try again shortly.')
  }
  let detail = ''
  try { detail = (await res.json())?.detail ?? '' } catch { /* non-JSON body */ }
  throw new Error(`${what} failed (${res.status})${typeof detail === 'string' && detail ? `: ${detail}` : ''}`)
}

// The catalog is a fixed snapshot, so product pages can be served from cache for a
// day. They stay fast, and keep working while the free backend is asleep.
const CATALOG_CACHE: RequestInit = { next: { revalidate: 86400 } }

/** fetch() that reports a sleeping/unreachable backend clearly instead of "Failed to fetch". */
async function request(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init)
  } catch {
    throw new Error('Cannot reach the search engine. Check your connection, or wait a few minutes if the free server is waking up.')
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
 * modern browsers supply AVIF, WebP, or HEIC formats. Large photos are scaled
 * down: the model sees 224 px, so 12 MP phone uploads only cost time.
 */
const MAX_UPLOAD_SIDE = 1024

async function convertToJpeg(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      const canvas = document.createElement('canvas')
      const scale = Math.min(1, MAX_UPLOAD_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
      const ctx = canvas.getContext('2d')
      if (!ctx) { reject(new Error('Canvas not supported')); return }
      // JPEG has no transparency: put cut-out PNGs on white, not black.
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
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

/** Returns null for an unknown SKU (404) so the page can render notFound(). */
export async function getProduct(sku: string): Promise<ProductDetail | null> {
  if (mockEnabled()) {
    await new Promise(r => setTimeout(r, 200))
    return { ...MOCK_PRODUCT_DETAIL, sku }
  }
  const res = await request(`${BASE}/api/v1/products/${encodeURIComponent(sku)}`, CATALOG_CACHE)
  if (res.status === 404) return null
  if (!res.ok) return fail(res, 'Product')
  const raw = await res.json()
  return {
    ...raw,
    image_urls: raw.image_urls ?? [],
    style_tags: raw.style_tags ?? [],
    materials: raw.materials ?? [],
    available_sizes: raw.sizes_available ?? [],
    unavailable_sizes: raw.sizes_out_of_stock ?? [],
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
  const res = await request(`${BASE}/api/v1/products/${encodeURIComponent(sku)}/outfit`, CATALOG_CACHE)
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
  const res = await request(`${BASE}/api/v1/search/similar/${encodeURIComponent(sku)}?top_n=${topN}`, CATALOG_CACHE)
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
