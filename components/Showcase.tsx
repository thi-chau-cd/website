'use client'
import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { CAREER_URL, items, itemById, jobs, lines, me, type Item } from '@/lib/content'
import { allTested, LIGHTS, useStore } from '@/lib/store'
import { ContactForm } from './ContactForm'

const Scene = lazy(() => import('./scene/Scene'))

const LIGHT_NAMES = { white: 'White lights', blue: 'Blue lights', yellow: 'Yellow lights', rainbow: 'Rainbow lights', off: 'Lights off' }

class Guard extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() {
    return this.state.bad
      ? <p className="nogl">This browser could not draw the 3D scene. Everything is still here: use the list below.</p>
      : this.props.children
  }
}

const Cross = () => <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>

function Bubble() {
  const { action, line, run } = useStore()
  const L = lines[action]
  const text = L.length ? L[action === 'shout' ? line % L.length : Math.min(line, L.length - 1)] : ''
  const mad = action === 'rage' && line > 0 && line < L.length - 1
  return <p id="bubble" key={`${run}-${line}`} className={`bubble ${action === 'shout' ? 'loud' : mad ? 'mad' : ''}`} data-on="false" aria-hidden="true">{text}</p>
}

function useBugs(demo?: boolean) {
  const squashed = useStore((s) => s.squashed)
  const [total, setTotal] = useState<number | null>(null)
  const sent = useRef(0)
  useEffect(() => {
    if (demo) return
    fetch('/api/bugs').then((r) => (r.ok ? r.json() : null)).then((d) => d && setTotal(d.total)).catch(() => {})
  }, [demo])
  useEffect(() => {
    if (demo || squashed <= sent.current) return
    const id = setTimeout(() => {
      const n = squashed - sent.current
      sent.current = squashed
      fetch('/api/bugs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ n }) })
        .then((r) => (r.ok ? r.json() : null)).then((d) => d && setTotal(d.total)).catch(() => {})
    }, 800)
    return () => clearTimeout(id)
  }, [squashed, demo])
  return { squashed, total }
}

/** The picture in a panel, and the same picture full size when it is pressed. */
function Picture({ image }: { image: NonNullable<Item['image']> }) {
  const big = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button className="picture" onClick={() => big.current?.showModal()} aria-label="Open the picture full size">
        <img {...image} />
      </button>
      <dialog ref={big} className="zoom" aria-label="Picture, full size" onClick={(e) => { if (e.target === e.currentTarget) big.current?.close() }}>
        <div><img {...image} /></div>
        <button className="close" onClick={() => big.current?.close()} aria-label="Close picture"><Cross /></button>
      </dialog>
    </>
  )
}

function Panel({ item, demo, bugs }: { item: Item; demo?: boolean; bugs: { squashed: number; total: number | null } }) {
  const select = useStore((s) => s.select)
  const title = useRef<HTMLHeadingElement>(null)
  const box = useRef<HTMLElement>(null)
  useEffect(() => { title.current?.focus({ preventScroll: true }); box.current?.scrollTo(0, 0) }, [item.id])
  const i = items.findIndex((x) => x.id === item.id)
  const next = [...items.slice(i + 1), ...items].find((x) => x.id !== 'checklist')! // the checklist leads to another page
  return (
    <aside className={`panel ${item.image ? 'wide' : ''}`} ref={box} aria-labelledby="panel-title">
      <button className="close" onClick={() => select(null)} aria-label="Close">
        <Cross />
      </button>
      <h2 id="panel-title" ref={title} tabIndex={-1}>{item.title}</h2>
      {item.image && <Picture image={item.image} />}
      <p className="lead">{item.lead}</p>
      {item.list && <dl className="facts">{item.list.map((l) => <div key={l.term}><dt>{l.term}</dt><dd>{l.text}</dd></div>)}</dl>}
      {item.kind === 'jobs' && (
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
      )}
      {item.kind === 'jobs' && <a className="more" href={CAREER_URL}>Read the full CV</a>}
      {item.kind === 'bugs' && (
        <p className="count" role="status">
          <strong>{bugs.squashed}</strong> {bugs.squashed === 1 ? 'bug' : 'bugs'} squashed by you
          {bugs.total !== null && <>, <strong>{bugs.total}</strong> by all visitors</>}. The pink one keeps coming back. Click it.
        </p>
      )}
      {item.kind === 'contact' && <ContactForm demo={demo} />}
      <button className="next" onClick={() => select(next.id)}>Next: {next.name}</button>
    </aside>
  )
}

export function Showcase({ demo }: { demo?: boolean }) {
  const { selected, tested, hovered, select, hover, playRandom, lights, setLights } = useStore()
  const [ready, setReady] = useState(false)
  const [still, setStill] = useState(false)
  const [mounted, setMounted] = useState(false)
  const bugs = useBugs(demo)
  const count = items.filter((i) => tested[i.id]).length
  const done = allTested(tested)

  useEffect(() => {
    const m = matchMedia('(prefers-reduced-motion: reduce)')
    const f = () => setStill(m.matches)
    f(); setMounted(true)
    m.addEventListener('change', f)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('dialog[open]') && useStore.getState().selected && select(null)
    addEventListener('keydown', esc)
    return () => { m.removeEventListener('change', f); removeEventListener('keydown', esc) }
  }, [select])

  // Ticking the clipboard: she runs to it, a sheet of paper slides up, and the career page opens.
  const leaving = selected === 'checklist'
  useEffect(() => {
    if (!leaving) return
    const id = setTimeout(() => { select(null); if (CAREER_URL.startsWith('#')) location.hash = CAREER_URL; else location.assign(CAREER_URL) }, still ? 0 : 1500)
    return () => clearTimeout(id)
  }, [leaving, still, select])
  // Remember what was tested, so the count is still there after a visit to the career page.
  useEffect(() => {
    try {
      const old = JSON.parse(sessionStorage.getItem('tested') ?? '{}')
      if (Object.keys(old).length) useStore.setState((s) => ({ tested: { ...old, ...s.tested } }))
    } catch {}
    return useStore.subscribe((s) => { try { sessionStorage.setItem('tested', JSON.stringify(s.tested)) } catch {} })
  }, [])

  // Keep the chosen item's button in view on narrow screens.
  const run = useRef<HTMLUListElement>(null)
  useEffect(() => {
    const el = selected && run.current?.querySelector<HTMLElement>(`[data-id="${selected}"]`)
    if (el && run.current) run.current.scrollTo({ left: el.offsetLeft - run.current.clientWidth / 2 + el.clientWidth / 2, behavior: still ? 'auto' : 'smooth' })
  }, [selected, still])

  return (
    <main className={`show ${selected && !leaving ? 'has-panel' : ''}`}>
      <div className="stage">
        {mounted && <Bubble />}
        <Guard>{mounted && <Suspense fallback={null}><Scene still={still} onReady={() => setReady(true)} /></Suspense>}</Guard>
      </div>
      {!ready && <p className="loading">Setting up the stage…</p>}

      <header>
        <div>
          <h1>{me.name}</h1>
          <p>Senior QA engineer in Ho Chi Minh City. 10+ years of testing, from health insurance to e-commerce.</p>
        </div>
        <nav aria-label="Site">
          <div className="lights" role="group" aria-label="Stage lights">
            <span aria-hidden="true">Lights</span>
            {LIGHTS.map((l) => (
              <button key={l} className={l} onClick={() => setLights(l)} aria-pressed={lights === l} aria-label={LIGHT_NAMES[l]} title={LIGHT_NAMES[l]} />
            ))}
          </div>
          <a href={CAREER_URL}>Career</a>
          <a href={me.linkedin}>LinkedIn</a>
        </nav>
      </header>

      {leaving && <div className="sheet" aria-hidden="true" />}
      {selected && !leaving && <Panel item={itemById[selected]} demo={demo} bugs={bugs} />}

      <footer>
        <div className="status">
          <p role="status">{done ? `All ${items.length} tested. Release approved!` : count ? `${count} of ${items.length} tested` : 'Test everything: click an object to give it its colour'}</p>
          <button onClick={() => { select(null); playRandom() }}>Surprise me</button>
        </div>
        <ul ref={run}>
          {items.map((i) => (
            <li key={i.id}>
              <button
                data-id={i.id} aria-pressed={selected === i.id}
                className={`${tested[i.id] ? 'ok' : ''} ${hovered === i.id ? 'hot' : ''}`}
                onClick={() => select(selected === i.id ? null : i.id)}
                onPointerEnter={() => hover(i.id)} onPointerLeave={() => hover(null)}
              >
                <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                  <rect x="1.2" y="1.2" width="13.6" height="13.6" rx="3.6" fill={tested[i.id] ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" />
                  {tested[i.id] && <path d="M4.4 8.3l2.5 2.5 4.8-5.4" fill="none" stroke="var(--cream)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
                </svg>
                {i.name}{tested[i.id] && <span className="sr"> (tested)</span>}
              </button>
            </li>
          ))}
        </ul>
      </footer>
    </main>
  )
}
