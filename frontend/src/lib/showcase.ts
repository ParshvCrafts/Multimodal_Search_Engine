import data from './showcase.json'

/** Real responses from the live engine, captured by tools/capture_showcase.py. */
export type ShowcaseSearch = (typeof data)['text'][number]

export const TEXT_SEARCHES: ShowcaseSearch[] = data.text
export const FORGIVING_SEARCHES: ShowcaseSearch[] = data.forgiving
export const PHOTO_SOURCE = data.photo.source
export const PHOTO_SEARCHES: ShowcaseSearch[] = data.photo.searches
export const CAPTURED = new Date(`${data.captured}T12:00:00Z`)
  .toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
