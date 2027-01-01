import { VOICE_CACHE } from './voicePack'

/**
 * Drops the service worker and its caches, then reloads, so the newest deploy is
 * fetched from the server. App data lives in localStorage and is not touched.
 *
 * Throws, leaving the installed app as it was, when the server can't be reached:
 * without the caches there would be nothing left to open offline.
 */
export async function forceUpdate(): Promise<void> {
  // The query keeps the service worker from answering out of its precache.
  const response = await fetch(`/?update=${Date.now()}`, { cache: 'no-store' })
  if (!response.ok) throw new Error(`Server answered ${response.status}`)

  if ('serviceWorker' in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations()
    await Promise.all(registrations.map((registration) => registration.unregister()))
  }
  if ('caches' in window) {
    // The voice is a large download that no release changes.
    const keys = (await caches.keys()).filter((key) => key !== VOICE_CACHE)
    await Promise.all(keys.map((key) => caches.delete(key)))
  }

  window.location.reload()
}
