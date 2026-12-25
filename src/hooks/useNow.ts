import { useEffect, useState } from 'react'
import { subscribeNow } from '@/lib/nowClock'

/** How many pages are loading: the clocks on screen wait for them. */
let loadingPages = 0

/**
 * Holds every clock on screen while the calling component is mounted. React drops the unfinished
 * render of a loading page on each tick, so on a slow device a long page would never appear. The
 * workout itself goes on: only what is drawn waits.
 */
export function useHoldClocks(): void {
  useEffect(() => {
    loadingPages += 1
    return () => {
      loadingPages -= 1
    }
  }, [])
}

/** The current time in milliseconds, refreshed a few times a second by the one shared clock. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    setNow(Date.now())
    return subscribeNow((next) => {
      if (loadingPages === 0) {
        setNow(next)
      }
    })
  }, [])

  return now
}
