import { useEffect } from 'react'

const RETRY_MS = 10_000

/**
 * Keeps the screen on while `active`. The browser can deny the lock or take it back at any time
 * (battery saver, hidden tab, no tap since a reload), so while there is none it is asked for again
 * on return, on the next tap and every few seconds. Without it the workout still works.
 */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
      return
    }

    let sentinel: WakeLockSentinel | null = null
    let pending = false
    let cancelled = false

    const request = async () => {
      if (sentinel !== null || pending || document.visibilityState !== 'visible') {
        return
      }

      pending = true
      try {
        const lock = await navigator.wakeLock.request('screen')
        if (cancelled) {
          void lock.release()
          return
        }

        sentinel = lock
        lock.addEventListener('release', () => {
          sentinel = null
        })
      } catch {
        // Denied: the next retry asks again.
      } finally {
        pending = false
      }
    }

    const retry = () => void request()

    retry()
    const timer = window.setInterval(retry, RETRY_MS)
    document.addEventListener('visibilitychange', retry)
    document.addEventListener('click', retry, true)

    return () => {
      cancelled = true
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', retry)
      document.removeEventListener('click', retry, true)
      void sentinel?.release()
      sentinel = null
    }
  }, [active])
}
