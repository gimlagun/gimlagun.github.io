import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

/**
 * Names the browser tab after the page heading and, after a navigation, moves
 * focus there so keyboard and screen reader users know the page changed. Render
 * it after the routes, inside their Suspense boundary: its effects then wait
 * for the page chunk to load.
 */
export function RouteFocus({
  moveFocus,
  useHeading = true,
}: {
  /** False on the first page load, where the browser owns the focus. */
  moveFocus: boolean
  /** False where the heading is a slogan rather than a page name. */
  useHeading?: boolean
}) {
  const { i18n } = useTranslation()

  useEffect(() => {
    const name = useHeading ? document.querySelector('h1')?.textContent?.trim() : ''
    document.title = name ? `${name} - Gimlagun` : 'Gimlagun'
  }, [useHeading, i18n.resolvedLanguage])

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
