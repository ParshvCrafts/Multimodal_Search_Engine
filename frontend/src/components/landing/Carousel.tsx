'use client'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import Link from 'next/link'
import { FEATURED_PRODUCTS, type FeaturedProduct } from '@/lib/featured-products'

const CARDS: FeaturedProduct[] = FEATURED_PRODUCTS.slice(0, 8)
const VISIBLE = 4
const GAP = 20
const TOTAL = CARDS.length // 8

/*
 * Seamless infinite loop strategy:
 *
 * Track layout: [clone set] [REAL set] [clone set]
 *                 0..7        8..15       16..23
 *
 * We always start viewing from the REAL set (index 8).
 * When advancing past MAX_IDX into the trailing clones, we animate the
 * transition, then snap back to the equivalent leading-clone position.
 * Because the clones are visually identical, the snap is invisible.
 */
const ALL_CARDS = [...CARDS, ...CARDS, ...CARDS]
const OFFSET = TOTAL          // 8 — first real card
const MIN_IDX = OFFSET        // 8
const MAX_IDX = OFFSET + TOTAL - VISIBLE  // 12

export default function Carousel() {
  const trackRef = useRef<HTMLDivElement>(null)
  const [current, setCurrent] = useState(MIN_IDX)
  const busyRef = useRef(false)
  const hoveredRef = useRef(false)
  const currentRef = useRef(MIN_IDX)
  const pendingRef = useRef<(() => void) | null>(null)
  const [hovered, setHovered] = useState(false)

  // ── Helpers ────────────────────────────────────────────────────────────
  const cardWidth = (): number => {
    const card = trackRef.current?.querySelector('.carousel-card') as HTMLElement | null
    return card ? card.offsetWidth + GAP : 0
  }

  const goTo = (idx: number, animate: boolean) => {
    const track = trackRef.current
    if (!track) return
    if (!animate) {
      track.style.transition = 'none'
    }
    track.style.transform = `translateX(-${idx * cardWidth()}px)`
    currentRef.current = idx
    setCurrent(idx)
    if (!animate) {
      // Force reflow so the instant move is applied before restoring transition
      void track.offsetHeight
      track.style.transition = 'transform 0.7s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
    }
  }

  // Runs cb once when the track's transition ends, or after a fallback timeout
  // if transitionend never fires (e.g. identical transform, hidden tab).
  const onTransitionEnd = (cb: () => void) => {
    const track = trackRef.current
    if (!track) return
    pendingRef.current?.()
    const cancel = () => {
      clearTimeout(timer)
      track.removeEventListener('transitionend', handler)
      if (pendingRef.current === cancel) pendingRef.current = null
    }
    const handler = (e: Event) => {
      if (e.target !== track) return
      cancel()
      cb()
    }
    const timer = setTimeout(() => { cancel(); cb() }, 1200)
    pendingRef.current = cancel
    track.addEventListener('transitionend', handler)
  }

  // ── Navigation ─────────────────────────────────────────────────────────
  // Reads currentRef (not state) so timers and handlers never act on a stale index.
  const step = (delta: 1 | -1) => {
    if (busyRef.current) return
    busyRef.current = true
    const next = currentRef.current + delta
    goTo(next, true)
    onTransitionEnd(() => {
      // Animated into a clone: snap to the equivalent real position.
      if (next > MAX_IDX) goTo(next - TOTAL, false)
      else if (next < MIN_IDX) goTo(next + TOTAL, false)
      busyRef.current = false
    })
  }

  // ── Lifecycle ──────────────────────────────────────────────────────────
  const reposition = useEffectEvent(() => goTo(currentRef.current, false))
  const autoAdvance = useEffectEvent(() => {
    if (!busyRef.current && !hoveredRef.current) step(1)
  })
  const cancelPending = useEffectEvent(() => pendingRef.current?.())

  // Initial position (skip leading clones) and re-apply the pixel offset on
  // resize, without animation; cancel any pending transition on unmount.
  useEffect(() => {
    reposition()
    window.addEventListener('resize', reposition)
    return () => {
      window.removeEventListener('resize', reposition)
      cancelPending()
    }
  }, [])

  // Auto-advance every 3.5s; pauses while hovered or focused, off for reduced motion
  useEffect(() => {
    if (hovered || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(autoAdvance, 3500)
    return () => clearInterval(id)
  }, [hovered])

  // ── Hover pause ────────────────────────────────────────────────────────
  const handleMouseEnter = () => {
    hoveredRef.current = true
    setHovered(true)
  }

  const handleMouseLeave = () => {
    hoveredRef.current = false
    setHovered(false)
  }

  // ── Dot indicator ──────────────────────────────────────────────────────
  const DOT_COUNT = TOTAL - VISIBLE + 1 // 5 positions
  const normalizedPos = ((current - MIN_IDX) % TOTAL + TOTAL) % TOTAL
  const activeDot = Math.min(normalizedPos, DOT_COUNT - 1)

  const jumpToDot = (dotIdx: number) => {
    const target = MIN_IDX + dotIdx
    if (busyRef.current || target === current) return
    busyRef.current = true
    goTo(target, true)
    onTransitionEnd(() => { busyRef.current = false })
  }

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <div style={{ padding: '80px 0', background: 'var(--bg-primary)', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
        padding: '0 56px 28px', marginBottom: '44px',
        borderBottom: '1px solid var(--border-hard)',
      }}>
        <span style={{
          fontFamily: "'Georgia', serif", fontSize: '36px',
          color: 'var(--text-primary)', fontWeight: 300, letterSpacing: '-0.01em',
        }}>
          Featured Pieces
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <Link href="/search" className="text-link" style={{
            fontSize: '13px', letterSpacing: '0.18em', textTransform: 'uppercase',
            color: 'var(--text-secondary)', textDecoration: 'none', transition: 'color 0.2s',
          }}>
            View all
          </Link>
          {[
            { label: '\u2190', delta: -1 as const, name: 'Previous products' },
            { label: '\u2192', delta: 1 as const, name: 'Next products' },
          ].map(({ label, delta, name }) => (
            <button key={label} type="button" onClick={() => step(delta)}
              aria-label={name} style={{
              width: '44px', height: '44px',
              border: '1px solid var(--border-strong)', background: 'transparent',
              color: 'var(--text-secondary)', fontSize: '16px', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 0.25s',
            }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Carousel viewport */}
      <div
        style={{ overflow: 'hidden', padding: '0 56px' }}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onFocus={handleMouseEnter}
        onBlur={handleMouseLeave}
      >
        <div
          ref={trackRef}
          style={{
            display: 'flex',
            gap: `${GAP}px`,
            transition: 'transform 0.7s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
            willChange: 'transform',
          }}
        >
          {ALL_CARDS.map((card, i) => {
            const isClone = i < OFFSET || i >= OFFSET + TOTAL
            return (
            <Link
              key={`${card.sku}-${i}`}
              className="carousel-slide card-link"
              href={`/products/${card.sku}`}
              aria-hidden={isClone ? 'true' : undefined}
              tabIndex={isClone ? -1 : undefined}
              style={{
                textDecoration: 'none',
                display: 'block',
                flex: `0 0 calc((100% - ${GAP * (VISIBLE - 1)}px) / ${VISIBLE})`,
                minWidth: 0,
              }}
            >
              <div className="carousel-card card" style={{
                background: 'var(--bg-card)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
              }}>
                {/* Image */}
                <div style={{
                  width: '100%', aspectRatio: '3/4',
                  background: 'var(--bg-card)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0,
                  overflow: 'hidden',
                }}>
                  {card.image_url ? (
                    <img
                      src={card.image_url}
                      alt={card.name}
                      loading="lazy"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  ) : (
                    <span style={{ fontSize: '11px', letterSpacing: '0.2em', color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                      Product Image
                    </span>
                  )}
                </div>
                {/* Body */}
                <div style={{ padding: '18px 2px 2px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <div style={{ fontSize: '11px', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '7px' }}>
                    {card.brand}
                  </div>
                  <div className="clamp-2" style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.5, fontWeight: 300, marginBottom: '12px' }}>
                    {card.name}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                    <span className="num" style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>&pound;{card.price.toFixed(2)}</span>
                    <span style={{ fontSize: '11px', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>{card.category}</span>
                  </div>
                </div>
              </div>
            </Link>
            )
          })}
        </div>
      </div>

      {/* Dots */}
      <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '44px' }}>
        {Array.from({ length: DOT_COUNT }, (_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Go to slide ${i + 1}`}
            aria-current={activeDot === i ? 'true' : undefined}
            onClick={() => jumpToDot(i)}
            style={{
              // 2px bar drawn inside a 24px-tall hit area (content-box clip)
              height: '24px',
              width: activeDot === i ? '56px' : '28px',
              background: activeDot === i ? 'var(--accent)' : 'var(--border-strong)',
              backgroundClip: 'content-box',
              border: 'none', padding: '11px 0', cursor: 'pointer',
              transition: 'background 0.3s, width 0.35s',
            }}
          />
        ))}
      </div>
    </div>
  )
}
