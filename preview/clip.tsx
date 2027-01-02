// The page that scripts/render-clip.mjs films, one frame at a time.
import '@fontsource/anton/400.css'
import '@fontsource/be-vietnam-pro/600.css'
import '../app/globals.css'
import { invalidate } from '@react-three/fiber'
import { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import ClipScene, { type Reel } from '../components/scene/ClipScene'
import { LENGTH, sayAt } from '../components/scene/clipMoves'

function App() {
  const reel = useRef<Reel>({ t: 0, playing: false })
  const [say, setSay] = useState('')
  const frame = () => new Promise((r) => requestAnimationFrame(r))
  Object.assign(window, { LENGTH, seek: async (t: number) => { reel.current.t = t; setSay(sayAt(t) || say); invalidate(); await frame(); invalidate(); await frame(); await frame() } })
  return <main className="show"><div className="stage"><p id="bubble" className="bubble" data-on="false">{say}</p><ClipScene reel={reel} onTick={() => {}} capture onReady={() => Object.assign(window, { ready: true })} /></div></main>
}
createRoot(document.getElementById('root')!).render(<App />)
