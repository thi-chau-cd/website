'use client'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { CAREER_URL, SITE_URL } from '@/lib/content'
import { Guard } from './Guard'
import type { Reel } from './scene/ClipScene'
import { darkness, LENGTH } from './scene/clipMoves'
import './clip.css'

const ClipScene = lazy(() => import('./scene/ClipScene'))
/** The moment shown to people who asked for less motion. */
const POSTER = 23.5

export function Clip({ demo }: { demo?: boolean }) {
  const reel = useRef<Reel>({ t: 0, playing: false })
  const bar = useRef<HTMLInputElement>(null), dark = useRef<HTMLDivElement>(null), audio = useRef<HTMLAudioElement>(null)
  const [mounted, setMounted] = useState(false)
  const [ready, setReady] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [ended, setEnded] = useState(false)
  const [sound, setSound] = useState(true)
  const resting = useRef(false) // on the poster picture, before the first play

  const music = (on: boolean) => {
    const a = audio.current
    if (!a) return
    if (!on) return a.pause()
    a.currentTime = Math.min(reel.current.t, LENGTH)
    a.play().catch((e: DOMException) => { if (e.name !== 'AbortError') setSound(false) }) // browsers want a click first
  }
  const play = (on: boolean) => { reel.current.playing = on; setPlaying(on); music(on && sound) }
  const go = (t: number) => { reel.current.t = t; setEnded(t >= LENGTH) }

  useEffect(() => {
    setMounted(true)
    const away = () => { if (document.hidden) { reel.current.playing = false; setPlaying(false); audio.current?.pause() } }
    document.addEventListener('visibilitychange', away)
    return () => document.removeEventListener('visibilitychange', away)
  }, [])
  const begin = () => {
    setReady(true)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { go(POSTER); resting.current = true } else play(true)
  }
  const tick = (t: number) => {
    const r = reel.current, a = audio.current
    // The picture follows the music, so a slow device skips frames instead of falling behind.
    if (r.playing && a && !a.paused && Math.abs(a.currentTime - t) > 0.12) r.t = a.currentTime
    if (r.t >= LENGTH && r.playing) { r.t = LENGTH; play(false); setEnded(true) }
    if (bar.current) bar.current.value = String(r.t)
    if (dark.current) dark.current.style.opacity = String(darkness(r.t))
  }
  const press = () => {
    if (ended || resting.current) { resting.current = false; go(0); play(true) } else play(!playing)
  }

  return (
    <main className="show clip-page">
      <div className="stage">
        <Guard>{mounted && <Suspense fallback={null}><ClipScene reel={reel} onTick={tick} onReady={begin} /></Suspense>}</Guard>
      </div>
      <div className="dark" ref={dark} aria-hidden="true" />
      <audio ref={audio} src="/clip.mp3" preload="auto" />
      {!ready && <p className="loading">Getting ready to jump…</p>}
      <header>
        <div>
          <h1>Jumping into 2027</h1>
          <p className="sr">A short 3D clip with music. Thi jumps from 2024 to 2025 and from 2025 to 2026 and lands both. The gap to 2027 is huge: three bugs try it first and drop into the clouds. Thi jumps anyway, falls short, hangs from the edge by one hand, climbs up, and watches the fireworks.</p>
        </div>
        <nav aria-label="Site"><a href={SITE_URL}>3D stage</a><a href={CAREER_URL}>Career</a></nav>
      </header>
      <footer className="player">
        <button className="main" onClick={press} disabled={!ready}>{ended ? 'Play again' : playing ? 'Pause' : 'Play'}</button>
        <input ref={bar} type="range" min={0} max={LENGTH} step={0.05} defaultValue={0} aria-label="Position in the clip" onChange={(e) => { resting.current = false; play(false); go(+e.target.value) }} />
        <button onClick={() => { setSound(!sound); music(!sound && playing) }}>{sound ? 'Mute' : 'Sound on'}</button>
        {!demo && <a href="/clip.mp4" download="thi-chau-2027.mp4">Download video</a>}
      </footer>
    </main>
  )
}
