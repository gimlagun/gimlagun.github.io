import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import './index.css'
import './i18n'
import { upgradeStoredData } from './lib/upgrade/upgradeStorage'

// Whatever the device stores is brought to the current model before anything reads it. When it
// could not be written (storage full), the app still shows everything: reading converts too.
upgradeStoredData()

// Reload once a new build's service worker takes over, so an open tab never
// keeps running against assets the deploy has already replaced.
registerSW({ immediate: true })

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element not found')
}

createRoot(rootElement).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
