import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { loadAudio } from './lib/speech'
import { loadPictures } from './components/Pic'

// Start fetching the voice and sound-effect packs straight away.
void loadAudio()
void loadPictures()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
