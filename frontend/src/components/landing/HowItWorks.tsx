import { BENCHMARK_URL, REPO_URL } from '@/lib/links'
import s from './Landing.module.css'

const STEPS = [
  { title: 'Read', text: 'Fixes typos, translates French, Spanish, German and Italian, and pulls out color, garment and price.' },
  { title: 'Encode', text: 'FashionCLIP turns your words or photo into numbers that can be compared with each other.' },
  { title: 'Retrieve', text: 'FAISS finds the closest product descriptions among all 29,971.' },
  { title: 'Rank', text: 'Meaning, exact words, style and stock settle the final order.' },
]

export default function HowItWorks() {
  return (
    <section id="how" className={s.how}>
      <div className="wrap">
        <h2>What happens when you search</h2>
        <ol className={s.steps}>
          {STEPS.map(step => (
            <li key={step.title}><h3>{step.title}</h3><p>{step.text}</p></li>
          ))}
        </ol>
        <div className={s.proof}>
          <p className={s.proofText}>
            Given one of a product&rsquo;s own catalog photos, Interlace puts that exact product in its top 10 <strong>about half the time</strong>: 99 of 200 random products.
          </p>
          <div className={s.proofLinks}>
            <a className={`btn ${s.onDye}`} href={REPO_URL}>Star it on GitHub</a>
            <a className={s.plain} href={BENCHMARK_URL}>How it was measured</a>
          </div>
        </div>
      </div>
    </section>
  )
}
