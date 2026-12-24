/**
 * What the app's one live region says. Screen readers hear events (a rest is over, the workout
 * is paused), never a number that ticks. Any screen may announce; the region exists once.
 */
let message = ''
let fade: ReturnType<typeof setTimeout> | null = null
const listeners = new Set<() => void>()

/** Long enough to be read out; after it, the same news can be announced again. */
const FADE_MS = 6000

function set(next: string) {
  if (next !== message) {
    message = next
    for (const listener of listeners) {
      listener()
    }
  }
}

export function announce(text: string | null): void {
  if (fade !== null) {
    clearTimeout(fade)
    fade = null
  }

  set(text ?? '')
  if (text) {
    fade = setTimeout(() => {
      fade = null
      set('')
    }, FADE_MS)
  }
}

export function getAnnouncement(): string {
  return message
}

export function subscribeAnnouncement(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
