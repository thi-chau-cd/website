import type { Metadata } from 'next'
import { items, jobs, me } from '@/lib/content'

export const metadata: Metadata = { title: 'Thi Chau, résumé' }

export default function Resume() {
  return (
    <main className="cv"><div>
      <a href="/">Back to the 3D showcase</a>
      <h1>{me.fullName}</h1>
      <p className="intro">{me.summary}</p>
      <dl className="reach">
        <div><dt>Email</dt><dd><a href={`mailto:${me.email}`}>{me.email}</a></dd></div>
        <div><dt>Phone</dt><dd><a href={`tel:${me.phone}`}>{me.phone}</a></dd></div>
        <div><dt>City</dt><dd>{me.city}</dd></div>
      </dl>
      <h2>Experience</h2>
      <ol className="jobs">
        {jobs.map((j) => (
          <li key={j.company + j.dates}>
            <h3>{j.company}</h3>
            <p className="when">{j.role}, {j.dates}</p>
            <p>{j.about}</p>
            <ul>{j.points.map((p) => <li key={p}>{p}</li>)}</ul>
          </li>
        ))}
      </ol>
      {items.filter((i) => i.list).map((i) => (
        <section key={i.id}>
          <h2>{i.title}</h2>
          <dl className="facts">{i.list!.map((l) => <div key={l.term}><dt>{l.term}</dt><dd>{l.text}</dd></div>)}</dl>
        </section>
      ))}
    </div></main>
  )
}
