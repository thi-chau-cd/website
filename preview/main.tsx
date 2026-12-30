import '@fontsource/anton/400.css'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/600.css'
import '../app/globals.css'
import { createRoot } from 'react-dom/client'
import { Showcase } from '../components/Showcase'
createRoot(document.getElementById('root')!).render(<Showcase demo />)
