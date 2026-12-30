import '@fontsource/anton/400.css'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/600.css'
import '../app/globals.css'
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Career } from '../components/Career'
import { Showcase } from '../components/Showcase'

// The preview is one file, so the two pages share it: #home is the stage, anything else is the career page.
const isHome = () => ['', '#', '#home'].includes(location.hash)
function App() {
  const [home, setHome] = useState(isHome)
  useEffect(() => {
    const f = () => setHome(isHome())
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  useEffect(() => { if (!home) (location.hash === '#career' ? null : document.querySelector(location.hash))?.scrollIntoView() ?? scrollTo(0, 0) }, [home])
  return home ? <Showcase demo /> : <Career demo />
}
createRoot(document.getElementById('root')!).render(<App />)
