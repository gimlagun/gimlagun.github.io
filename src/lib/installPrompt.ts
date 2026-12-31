/**
 * Captures the browser's install offer for the PWA.
 *
 * `beforeinstallprompt` fires once per page load, usually long before the
 * settings screen mounts, so the event is kept at module level and the UI
 * subscribes to it later.
 */

import { endInstallInvitation } from './installInvitation'
import { browserWay, type BrowserWay } from './installWay'
import { countEvent } from './usage'

export interface BeforeInstallPromptEvent extends Event {
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
  prompt: () => Promise<void>
}

export type InstallChoice = 'accepted' | 'dismissed'

/**
 * What the install page has to explain. `installed` is the installed app itself, `done` the browser
 * that has just installed it, and `prompt` a browser that offers its own dialog.
 */
export type InstallWay = BrowserWay | 'installed' | 'done' | 'prompt'

let deferredPrompt: BeforeInstallPromptEvent | null = null
let justInstalled = false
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
    justInstalled = false
    notify()
  })

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    justInstalled = true
    endInstallInvitation()
    countEvent('app-installed')
    notify()
  })
}

export function installWay(): InstallWay {
  if (isStandalone()) return 'installed'
  if (justInstalled) return 'done'
  if (deferredPrompt) return 'prompt'
  return browserWay(navigator.userAgent, navigator.maxTouchPoints)
}

/**
 * Whether the home may invite to install. Without its dialog, Chrome cannot install the app or has it
 * already; Firefox on Android never has one. On an iPhone the installed app starts empty, so only
 * the install page speaks of it.
 */
export function isInstallInvitable(): boolean {
  const way = installWay()
  return way === 'prompt' || (way === 'android' && navigator.userAgent.includes('Firefox'))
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
  if (outcome === 'dismissed') endInstallInvitation()
  notify()
  return outcome
}
