/** Fast enough for a countdown to change on the second, slow enough to stay cheap. */
const TICK_MS = 250

const listeners = new Set<(now: number) => void>()
let timer: ReturnType<typeof setInterval> | null = null

function emit() {
  const now = Date.now()
  for (const item of [...listeners]) {
    item(now)
  }
}

function start() {
  timer = setInterval(emit, TICK_MS)
}

/**
 * Calls `listener` with the time on every tick of the one shared interval, which only runs
 * while somebody listens. Every clock on screen reads this, so none has an interval of its own.
 */
export function subscribeNow(listener: (now: number) => void): () => void {
  listeners.add(listener)
  if (timer === null) {
    start()
  }

  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && timer !== null) {
      clearInterval(timer)
      timer = null
    }
  }
}

/**
 * Ticks now and starts the beat again from this moment. An action of the user does it, so a
 * countdown it started changes on the second exactly, not up to a tick late.
 */
export function restartNow() {
  if (timer === null) {
    return
  }

  clearInterval(timer)
  start()
  emit()
}
