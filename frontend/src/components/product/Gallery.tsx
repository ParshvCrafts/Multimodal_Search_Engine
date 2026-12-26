'use client'
import { useState } from 'react'
import ProductImage from '@/components/common/ProductImage'
import s from './Product.module.css'

interface Props {
  imageUrls: string[]
  imageUrl: string
  productName: string
}

export default function Gallery({ imageUrls, imageUrl, productName }: Props) {
  const [active, setActive] = useState(0)
  const photos = [imageUrl, ...imageUrls.filter(u => u && u !== imageUrl)].filter(Boolean).slice(0, 4)

  return (
    <div className={s.gallery}>
      {photos.length > 1 && (
        <div className={s.thumbs} role="group" aria-label="Product photos">
          {photos.map((url, i) => (
            <button key={url} type="button" aria-label={`Photo ${i + 1} of ${photos.length}`} aria-pressed={i === active} onClick={() => setActive(i)}>
              <span className="photo"><ProductImage src={url} alt="" sizes="80px" /></span>
            </button>
          ))}
        </div>
      )}
      <div className={`photo ${s.main}`}>
        <ProductImage src={photos[active]} alt={productName} sizes="(max-width: 64rem) 92vw, 48vw" priority />
      </div>
    </div>
  )
}
