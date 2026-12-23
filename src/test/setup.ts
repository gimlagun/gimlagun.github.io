import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import './memoryStorage'
import i18n from '@/i18n'

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage('en')
  window.localStorage.clear()
  document.documentElement.classList.remove('dark')
})

// jsdom does not implement scrolling.
Object.defineProperty(window, 'scrollTo', {
  writable: true,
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
