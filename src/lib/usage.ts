import { matchPath } from 'react-router-dom'

/**
 * Anonymous usage counts (`docs/usage-counts.md`). Only what is listed here can be sent: keep it
 * in step with the "Usage counts" section of the privacy policy.
 */
export type UsageEvent =
  | 'workout-started'
  | 'workout-finished'
  | 'routine-library'
  | 'routine-generated'
  | 'routine-imported'
  | 'routine-own'
  | 'plan-library'
  | 'plan-generated'
  | 'plan-imported'
  | 'plan-own'
  | 'reason-sport'
  | 'reason-gym'
  | 'reason-home'
  | 'reason-log'
  | 'reason-other'
  | 'app-installed'

/** Every route of `App`, fixed addresses before the ones with an id. */
export const usageScreens = [
  '/',
  '/routines',
  '/routines/new',
  '/routines/generate',
  '/routines/import',
  '/routines/:routineId',
  '/routines/:routineId/edit',
  '/workout/:routineId',
  '/plans',
  '/plans/new/manual',
  '/plans/generate',
  '/plans/import',
  '/plans/library/:libraryPlanId',
  '/plans/:planId',
  '/plans/:planId/edit',
  '/plans/:planId/refresh',
  '/library',
  '/library/:routineId',
  '/sports/:sportId',
  '/shared',
  '/history',
  '/progress',
  '/progress/:exerciseSlug',
  '/log',
  '/about',
  '/privacy',
  '/terms',
  '/settings',
  '/install',
  '/profile',
  '/data',
  '/feedback',
] as const

type UsageScreen = (typeof usageScreens)[number] | '/not-found'

/** The route of an address, so an id or a mistyped address never leaves the device. */
export function usageScreen(pathname: string): UsageScreen {
  return usageScreens.find((pattern) => matchPath(pattern, pathname)) ?? '/not-found'
}

/** The site the visit came from, without the page; null from Gimlagun itself or unknown. */
function referringSite(): string | null {
  try {
    const { origin, protocol } = new URL(document.referrer)
    return protocol.startsWith('http') && origin !== window.location.origin ? origin : null
  } catch {
    return null
  }
}

/** Sends one count and forgets it: offline, blocked or failed, the app never notices. */
function send(params: Record<string, string>): void {
  const endpoint = import.meta.env.VITE_GOATCOUNTER_URL
  if (!endpoint || navigator.webdriver) {
    return
  }

  const query = new URLSearchParams({
    ...params,
    s: String(window.screen.width),
    rnd: Math.random().toString(36).slice(2, 7),
  })

  try {
    void fetch(`${endpoint}?${query}`, {
      method: 'POST',
      mode: 'no-cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
    }).catch(() => {})
  } catch {
    // Counting is never worth an error.
  }
}

let referrerSent = false

export function countScreen(pathname: string): void {
  // The browser keeps the referrer of the first page for the whole visit.
  const site = referrerSent ? null : referringSite()
  referrerSent = true
  send({ p: usageScreen(pathname), ...(site ? { r: site } : {}) })
}

export function countEvent(event: UsageEvent): void {
  send({ p: event, e: 'true' })
}
