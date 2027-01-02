// The page that scripts/render-clip.mjs films, one frame at a time.
import '../app/globals.css'
import { invalidate } from '@react-three/fiber'
import { useRef } from 'react'
import { createRoot } from 'react-dom/client'
import ClipScene, { type Reel } from '../components/scene/ClipScene'
import { darkness, LENGTH } from '../components/scene/clipMoves'

function App() {
  const reel = useRef<Reel>({ t: 0, playing: false }), dark = useRef<HTMLDivElement>(null)
  const frame = () => new Promise((r) => requestAnimationFrame(r))
  Object.assign(window, { LENGTH, seek: async (t: number) => { reel.current.t = t; dark.current!.style.opacity = String(darkness(t)); invalidate(); await frame(); invalidate(); await frame(); await frame() } })
  return <main className="show"><div className="stage"><ClipScene reel={reel} onTick={() => {}} capture onReady={() => Object.assign(window, { ready: true })} /></div><div ref={dark} style={{ position: 'absolute', inset: 0, background: '#0d1a33', opacity: 0 }} /></main>
}
createRoot(document.getElementById('root')!).render(<App />)
