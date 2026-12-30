import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import App from './home/App'
import './home/index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// The boat looks for the open water under the photo card, so the page has to be there first.
requestAnimationFrame(() => setTimeout(() => import('./home/sea.js')))
