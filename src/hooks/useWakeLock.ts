import { useEffect } from 'react'

/** Keeps the screen on while `active`. A denied request is ignored: the workout still works. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
      return
    }

    let sentinel: WakeLockSentinel | null = null
    let cancelled = false

    const request = async () => {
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
        // Wake lock can be denied (battery saver, background tab).
      }
    }

    void request()

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && sentinel === null) {
        void request()
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', handleVisibility)
      void sentinel?.release()
      sentinel = null
    }
  }, [active])
}
