import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { applyScaleToRoot } from './utils/typescale'
import { capFogAtCloseRange } from './materials/cappedFog'

applyScaleToRoot(1, 1.618)
capFogAtCloseRange()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
