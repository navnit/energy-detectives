import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/baloo-2/latin-600.css'
import '@fontsource/baloo-2/latin-700.css'
import '@fontsource/baloo-2/latin-800.css'
import '@fontsource/atkinson-hyperlegible/latin-400.css'
import '@fontsource/atkinson-hyperlegible/latin-700.css'
import './styles/tokens.css'
import App from './App.tsx'
import { setClips } from './lib/speech'
import voice from './voice/manifest.json'

// The guide's recorded voice: one clip per line, served from public/voice/.
setClips(voice.clips, `${import.meta.env.BASE_URL}voice/`)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
