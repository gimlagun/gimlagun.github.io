import { useEffect, useState } from 'react'
import { subscribeNow } from '@/lib/nowClock'

/** The current time in milliseconds, refreshed a few times a second by the one shared clock. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    setNow(Date.now())
    return subscribeNow(setNow)
  }, [])

  return now
}
