import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useHref, useLocation } from 'react-router-dom'

/**
 * Names the browser tab after the page heading and, after a navigation, moves
 * focus there so keyboard and screen reader users know the page changed. Render
 * it after the routes, inside their Suspense boundary: its effects then wait
 * for the page chunk to load.
 */
export function RouteFocus({
  moveFocus,
  title,
}: {
  /** False on the first page load, where the browser owns the focus. */
  moveFocus: boolean
  /** For a page whose heading does not say enough in a search result (`src/lib/pageTitle.ts`). */
  title?: string
}) {
  const { i18n } = useTranslation()
  const { pathname } = useLocation()
  const address = useHref(pathname)

  useEffect(() => {
    const name = title ?? document.querySelector('h1')?.textContent?.trim()
    document.title = name ? `${name} - Gimlagun` : 'Gimlagun'
  }, [title, i18n.resolvedLanguage])

  // The HTML names the addresses of the page it was made for, one for each language, and its breadcrumbs. After
  // a navigation it shows other screens, and a browser would share that address instead of theirs.
  useEffect(() => {
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (canonical && new URL(canonical.href).pathname !== address) {
      canonical.remove()
      document
        .querySelectorAll('link[hreflang], script[type="application/ld+json"]')
        .forEach((element) => element.remove())
    }
  }, [address])

  useEffect(() => {
    const heading = document.querySelector('h1')
    // A page that focuses one of its own fields knows better.
    if (!moveFocus || !heading || heading.closest('main')?.contains(document.activeElement)) {
      return
    }

    heading.tabIndex = -1
    heading.focus({ preventScroll: true })
  }, [moveFocus])

  return null
}
