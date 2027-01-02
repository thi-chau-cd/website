'use client'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { CAREER_URL, SITE_URL } from '@/lib/content'
import { Guard } from './Guard'
import type { Reel } from './scene/ClipScene'
import { LENGTH, sayAt } from './scene/clipMoves'
import './clip.css'

const ClipScene = lazy(() => import('./scene/ClipScene'))
/** The moment shown to people who asked for less motion. */
const POSTER = 9.3

export function Clip({ demo }: { demo?: boolean }) {
  const reel = useRef<Reel>({ t: 0, playing: false })
  const bar = useRef<HTMLInputElement>(null)
  const [mounted, setMounted] = useState(false)
  const [ready, setReady] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [ended, setEnded] = useState(false)
  const [say, setSay] = useState('')
  const resting = useRef(false) // on the poster picture, before the first play
  const play = (on: boolean) => { reel.current.playing = on; setPlaying(on) }
  const go = (t: number) => { reel.current.t = t; setEnded(t >= LENGTH) }

  useEffect(() => setMounted(true), [])
  const begin = () => {
    setReady(true)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { go(POSTER); resting.current = true } else play(true)
  }
  const tick = (t: number) => {
    if (t >= LENGTH && reel.current.playing) { reel.current.t = LENGTH; play(false); setEnded(true) }
    if (bar.current) bar.current.value = String(t)
    const s = sayAt(t)
    if (s) setSay(s) // the old words stay while the bubble fades
  }
  const press = () => {
    if (ended || resting.current) { resting.current = false; go(0); play(true) } else play(!playing)
  }

  return (
    <main className="show clip-page">
      <div className="stage">
        {mounted && <p id="bubble" className="bubble" data-on="false" aria-hidden="true">{say}</p>}
        <Guard>{mounted && <Suspense fallback={null}><ClipScene reel={reel} onTick={tick} onReady={begin} /></Suspense>}</Guard>
      </div>
      {!ready && <p className="loading">Getting ready to jump…</p>}
      <header>
        <div>
          <h1>Jumping into 2027</h1>
          <p className="sr">A short 3D clip. Thi jumps from 2024 to 2025 and from 2025 to 2026 and lands both. On the way to 2027 she falls short, hangs from the edge by one hand, then climbs up and celebrates.</p>
        </div>
        <nav aria-label="Site"><a href={SITE_URL}>3D stage</a><a href={CAREER_URL}>Career</a></nav>
      </header>
      <footer className="player">
        <button onClick={press} disabled={!ready}>{ended ? 'Play again' : playing ? 'Pause' : 'Play'}</button>
        <input ref={bar} type="range" min={0} max={LENGTH} step={0.05} defaultValue={0} aria-label="Position in the clip" onChange={(e) => { resting.current = false; play(false); go(+e.target.value) }} />
        {!demo && <a href="/clip.mp4" download="thi-chau-2027.mp4">Download video</a>}
      </footer>
    </main>
  )
}
