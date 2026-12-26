import Link from 'next/link'

export default function NotFound() {
  return (
    <main id="main" className="wrap page-note">
      <h1>Not in this wardrobe</h1>
      <p>That page or product does not exist. Search for something like it instead.</p>
      <div><Link className="btn btn-dye" href="/search">Search products</Link></div>
    </main>
  )
}
