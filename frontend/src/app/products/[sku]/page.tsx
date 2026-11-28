import Breadcrumb from '@/components/product/Breadcrumb'
import Gallery from '@/components/product/Gallery'
import ProductInfo from '@/components/product/ProductInfo'
import Accordions from '@/components/product/Accordions'
import CompleteTheLook from '@/components/product/CompleteTheLook'
import Footer from '@/components/layout/Footer'
import { notFound } from 'next/navigation'
import { getProduct, getOutfit, getSimilar } from '@/lib/api'
import type { OutfitResponse, SearchResponse } from '@/lib/types'

interface Props {
  params: Promise<{ sku: string }>
}

export default async function ProductDetailPage({ params }: Props) {
  const { sku } = await params

  // The product itself is required (404 / error page if missing). Outfit and
  // similar items are optional sections: if either call fails, hide that section
  // instead of failing the whole page. In mock mode api.ts returns demo data.
  const [product, outfit, similar] = await Promise.all([
    getProduct(sku),
    getOutfit(sku).catch((): OutfitResponse => ({ items: [] })),
    getSimilar(sku, 5).catch((): SearchResponse | null => null),
  ])
  if (!product) notFound()

  const outfitItems = outfit.items
  const relatedItems = similar?.results ?? []

  return (
    <main>
      <Breadcrumb name={product.name} category={product.category} gender={product.gender} />

      {/* 58/42 split layout */}
      <div className="product-layout" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 58fr) minmax(0, 42fr)' }}>
        {/* Left: Gallery */}
        <Gallery
          imageUrls={product.image_urls ?? []}
          imageUrl={product.image_url}
          score={product.score}
          productName={product.name}
        />

        {/* Right: Info + Accordions */}
        <div>
          <ProductInfo product={product} />
          <div className="page-gutter" style={{ padding: '0 56px 40px 40px' }}>
            <Accordions product={product} />
          </div>
        </div>
      </div>

      {/* Full-width sections */}
      <CompleteTheLook items={outfitItems} title="Complete the Look" subtitle="Curated outfit pairings" />
      <CompleteTheLook
        items={relatedItems}
        title="You May Also Like"
        subtitle={product.category ? `More ${product.category}` : 'More like this'}
        subtitleHref={`/search?q=${encodeURIComponent(product.category || product.name)}`}
      />
      <Footer />
    </main>
  )
}
