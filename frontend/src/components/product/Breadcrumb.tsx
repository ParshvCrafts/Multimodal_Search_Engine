'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { BackIcon } from '@/components/common/Icons'
import { resultsUrl } from '@/lib/search-session'
import s from './Product.module.css'

export default function Breadcrumb({ category }: { category: string }) {
  const router = useRouter()
  return (
    <nav aria-label="Breadcrumb" className={`wrap ${s.crumbs}`}>
      {/* Not router.back(): the previous page may be another product. */}
      <button type="button" onClick={() => router.push(resultsUrl())}><BackIcon />Back to results</button>
      <Link href={`/search?q=${encodeURIComponent(category)}`}>More in {category}</Link>
    </nav>
  )
}
