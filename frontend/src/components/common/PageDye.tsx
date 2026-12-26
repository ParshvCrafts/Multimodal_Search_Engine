'use client'
import { useEffect } from 'react'
import { dyePage } from '@/lib/dye'

/** Dyes the page from a server component. */
export default function PageDye({ color }: { color: string | null }) {
  useEffect(() => { dyePage(color) }, [color])
  return null
}
