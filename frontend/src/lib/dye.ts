/** Colour families the catalog uses; each has a dye in globals.css. */
const DYES = [
  'black', 'white', 'red', 'pink', 'burgundy', 'orange', 'yellow', 'green', 'khaki',
  'blue', 'navy', 'purple', 'beige', 'brown', 'grey', 'multi', 'other',
] as const
export type Dye = (typeof DYES)[number] | 'none'

/** Solid sample per family for swatches. `multi`/`other` have no single colour. */
export const SAMPLE: Partial<Record<Dye, string>> = {
  black: '#16181b', white: '#ffffff', red: '#c81d34', pink: '#ee5fa3', burgundy: '#6b1230',
  orange: '#f0621b', yellow: '#f5c518', green: '#148a5c', khaki: '#7f7f42', blue: '#2f69de',
  navy: '#1b2a57', purple: '#8a68cf', beige: '#d3b388', brown: '#7a4d31', grey: '#8b9296',
}

export function toDye(colorFamily?: string | null): Dye {
  const c = colorFamily?.toLowerCase()
  return (DYES as readonly string[]).includes(c ?? '') ? (c as Dye) : 'none'
}

/** Dye the whole page. The transition lives in globals.css. */
export function dyePage(colorFamily?: string | null) {
  document.documentElement.dataset.dye = toDye(colorFamily)
}
