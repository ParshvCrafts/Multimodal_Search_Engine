/** ASOS CDN renditions. The catalog stores 1920 px URLs; cards need a fraction of that. */
const RENDITIONS = [[240, 238], [320, 317], [480, 476], [640, 634], [960, 952], [1920, 1926]] as const

export function photoUrl(url: string, width: (typeof RENDITIONS)[number][0]): string {
  if (!url.includes('images.asos-media.com')) return url
  const wid = RENDITIONS.find(([w]) => w === width)![1]
  return `${url.split('?')[0]}?$n_${width}w$&wid=${wid}&fit=constrain`
}

export function photoSrcSet(url: string): string | undefined {
  if (!url.includes('images.asos-media.com')) return undefined
  return RENDITIONS.map(([w, wid]) => `${photoUrl(url, w)} ${wid}w`).join(', ')
}

/** Fetch a catalog photo as a File so it can be used as a search photo. */
export async function photoAsFile(url: string, name: string): Promise<File> {
  const res = await fetch(photoUrl(url, 640))
  if (!res.ok) throw new Error(`photo ${res.status}`)
  const blob = await res.blob()
  return new File([blob], name, { type: blob.type || 'image/jpeg' })
}

// A File cannot travel in a URL, so a photo chosen on another page waits here
// for /search to pick up. Client-side navigation keeps module state alive.
let pending: File | null = null
export function setPendingPhoto(file: File | null) { pending = file }
export function peekPendingPhoto() { return pending }
