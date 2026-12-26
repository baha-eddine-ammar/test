import { createRoot } from 'react-dom/client'
import '@fontsource-variable/manrope/index.css'
import '@fontsource/herr-von-muellerhoff/latin-400.css'
import '@fontsource/herr-von-muellerhoff/latin-ext-400.css'
import '@fontsource/great-vibes/latin-400.css'
import '@fontsource/cormorant-garamond/latin-400.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-500-italic.css'
import '@fontsource/cormorant-garamond/latin-ext-500-italic.css'
import './styles/global.css'
import './styles/animations.css'
import { Hero } from './components/Hero'

createRoot(document.getElementById('root')!).render(<Hero />)
