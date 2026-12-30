/** Where the icon opens the app: `start_url` in the manifests. */
const START_PATH = '/routines'

/** The screen that a launch asks for, or null when the app should stay where it is. */
export function launchPath(targetURL: string | undefined): string | null {
  if (!targetURL) return null
  const { origin, pathname, search, hash } = new URL(targetURL)
  // The icon on its own brings the app back as it was, such as in the middle of a workout.
  if (origin !== window.location.origin || pathname === START_PATH) return null
  const path = pathname + search + hash
  const { location } = window
  return path === location.pathname + location.search + location.hash ? null : path
}
