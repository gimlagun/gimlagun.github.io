/**
 * Captures the browser's install offer for the PWA.
 *
 * `beforeinstallprompt` fires once per page load, usually long before the
 * settings screen mounts, so the event is kept at module level and the UI
 * subscribes to it later.
 */

export interface BeforeInstallPromptEvent extends Event {
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
  prompt: () => Promise<void>
}

export type InstallChoice = 'accepted' | 'dismissed'

let deferredPrompt: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()

function notify() {
  for (const listener of listeners) listener()
}

/** Whether this is the installed app and not a browser tab. */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false
  const displayMode = window.matchMedia('(display-mode: standalone)').matches
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true
  return displayMode || iosStandalone
}

/**
 * Whether this is a browser that keeps its data apart from the installed app, so a link opened
 * here is no use to someone who has it. Only Safari has `navigator.standalone`.
 */
export function isBrowserBesideApp(): boolean {
  return 'standalone' in navigator && !isStandalone()
}

/** The other way round: the installed app on an iPhone, where a link opens a browser without its data. */
export function isAppBesideBrowser(): boolean {
  return 'standalone' in navigator && isStandalone()
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    // Keep the browser's own mini-infobar from competing with the app's button.
    event.preventDefault()
    deferredPrompt = event as BeforeInstallPromptEvent
    notify()
  })

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    notify()
  })
}

/** Whether the browser offered an install that has not been used yet. */
export function isInstallAvailable(): boolean {
  return deferredPrompt !== null && !isStandalone()
}

export function subscribeToInstallPrompt(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Shows the browser's install dialog and returns what the user chose. */
export async function promptInstall(): Promise<InstallChoice | null> {
  const event = deferredPrompt
  if (!event) return null

  await event.prompt()
  const { outcome } = await event.userChoice

  // A prompt event can only be used once, so drop it either way.
  deferredPrompt = null
  notify()
  return outcome
}
