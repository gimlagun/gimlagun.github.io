import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Resets the scroll position whenever the route changes. Not on the first page: people may have
 * started to read its HTML before the app was ready.
 */
export function ScrollToTop() {
  const { pathname } = useLocation()

  const shown = useRef(pathname)

  useEffect(() => {
    if (shown.current === pathname) {
      return
    }

    shown.current = pathname
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}
