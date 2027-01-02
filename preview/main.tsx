import '@fontsource/anton/400.css'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/600.css'
import '../app/globals.css'
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Career } from '../components/Career'
import { Clip } from '../components/Clip'
import { Showcase } from '../components/Showcase'

// The preview is one file, so the pages share it: #home is the stage, #clip the clip, anything else is the career page.
const where = () => (['', '#', '#home'].includes(location.hash) ? 'home' : location.hash === '#clip' ? 'clip' : 'career')
function App() {
  const [page, setPage] = useState(where)
  useEffect(() => {
    const f = () => setPage(where())
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  useEffect(() => { if (page === 'career') (location.hash === '#career' ? null : document.querySelector(location.hash))?.scrollIntoView() ?? scrollTo(0, 0) }, [page])
  return page === 'home' ? <Showcase demo /> : page === 'clip' ? <Clip demo /> : <Career demo />
}
createRoot(document.getElementById('root')!).render(<App />)
