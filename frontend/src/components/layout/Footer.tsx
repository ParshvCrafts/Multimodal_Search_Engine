import { API_DOCS_URL, AUTHOR_URL, BENCHMARK_URL, REPO_URL, WRITEUP_URL } from '@/lib/links'
import s from './Layout.module.css'

export default function Footer() {
  return (
    <footer className={s.footer}>
      <div className={`wrap ${s.footerInner}`}>
        <p className={s.credit}>
          Built at UC Berkeley by <a href={AUTHOR_URL}>Parshv Patel</a>. A student project, not affiliated with ASOS.
          Product names and photos belong to ASOS and its brands.
        </p>
        <ul className={s.footerLinks}>
          <li><a href={REPO_URL}>Source code</a></li>
          <li><a href={WRITEUP_URL}>Write-up</a></li>
          <li><a href={BENCHMARK_URL}>Benchmark</a></li>
          <li><a href={API_DOCS_URL}>API docs</a></li>
        </ul>
      </div>
    </footer>
  )
}
