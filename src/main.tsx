import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import './index.css'
import i18n from './i18n'
import { upgradeStoredData } from './lib/upgrade/upgradeStorage'
import { preloadPublicPage } from './pages/publicRoutes'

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

const root = createRoot(rootElement)

function start() {
  root.render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>,
  )
}

// Public pages come with their content in the HTML, in English. It stays on screen until the app can
// show the same page, instead of giving way to a loading message.
if (rootElement.hasChildNodes() && i18n.language === 'en') {
  // When the page cannot be loaded, the app says so.
  void preloadPublicPage(window.location.pathname).then(start, start)
} else {
  start()
}
