import '@testing-library/jest-dom/vitest'
import { afterEach, vi } from 'vitest'
import './memoryStorage'

// jsdom cannot tell what is on the screen, so the library would draw a figure on every card.
vi.mock('@/components/ExerciseThumbnail', () => ({ ExerciseThumbnail: () => null }))

// Pure logic tests run in the node environment (`@vitest-environment node`).
// Only install the DOM helpers, and load the React and i18n modules they need,
// when the test actually has a DOM.
const hasDom = typeof window !== 'undefined' && typeof document !== 'undefined'

const { cleanup } = hasDom ? await import('@testing-library/react') : { cleanup: () => {} }
const i18n = hasDom ? (await import('@/i18n')).default : null

afterEach(async () => {
  cleanup()
  await i18n?.changeLanguage('en')
  globalThis.localStorage?.clear()
  if (hasDom) {
    document.documentElement.classList.remove('dark')
  }
})

if (hasDom) {
  // jsdom has the element but not its methods. The focus is left to the browser.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }

  // jsdom does not implement scrolling.
  Object.defineProperty(window, 'scrollTo', {
    writable: true,
    value: () => {},
  })

  Object.defineProperty(Element.prototype, 'scrollTo', {
    writable: true,
    configurable: true,
    value: () => {},
  })

  Object.defineProperty(Element.prototype, 'scrollIntoView', {
    writable: true,
    configurable: true,
    value: () => {},
  })

  // jsdom does not implement matchMedia, which the responsive hook relies on.
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string): MediaQueryList =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  })
}
