import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import PageDye from '@/components/common/PageDye'
import Breadcrumb from '@/components/product/Breadcrumb'
import Gallery from '@/components/product/Gallery'
import ProductInfo from '@/components/product/ProductInfo'
import ProductRow from '@/components/product/ProductRow'
import s from '@/components/product/Product.module.css'
import { getOutfit, getProduct, getSimilar } from '@/lib/api'
import { photoUrl } from '@/lib/photo'
import type { OutfitItem, SearchResultItem } from '@/lib/types'

interface Props { params: Promise<{ sku: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { sku } = await params
  // A sleeping backend should show the error page, not break the metadata.
  const product = await getProduct(sku).catch(() => null)
  if (!product) return { title: 'Product' }
  return {
    title: product.name,
    description: `${product.name} by ${product.brand}, £${product.price.toFixed(2)}.`,
    openGraph: product.image_url ? { images: [photoUrl(product.image_url, 960)] } : undefined,
  }
}

// Optional sections: if a call fails, log it and hide the section, keep the page.
async function optional<T>(what: string, sku: string, call: Promise<T[]>): Promise<T[]> {
  try {
    return await call
  } catch (err) {
    console.error(`[interlace] ${what} failed for ${sku}`, err)
    return []
  }
}

export default async function ProductDetailPage({ params }: Props) {
  const { sku } = await params
  const [product, outfit, similar] = await Promise.all([
    getProduct(sku),
    optional<OutfitItem>('outfit', sku, getOutfit(sku).then(r => r.items)),
    optional<SearchResultItem>('similar items', sku, getSimilar(sku, 5).then(r => r.results)),
  ])
  if (!product) notFound()

  return (
    <main id="main">
      <PageDye color={product.color_family} />
      <Breadcrumb category={product.category} />
      <div className={`wrap ${s.layout}`}>
        <Gallery imageUrls={product.image_urls} imageUrl={product.image_url} productName={product.name} />
        <ProductInfo product={product} />
      </div>
      <ProductRow title="More like this" items={similar} />
      <ProductRow title="Wear it with" items={outfit} />
    </main>
  )
}
