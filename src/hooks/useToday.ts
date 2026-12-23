import { useEffect, useState } from 'react'
import { localDateKey } from '@/lib/planProgress'

function millisecondsUntilTomorrow(now: Date): number {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return tomorrow.getTime() - now.getTime()
}

/**
 * Today as a local date key, refreshed at midnight and when the tab becomes
 * visible again. A workout app can stay open for hours across a day change.
 */
export function useToday(): string {
  const [today, setToday] = useState(() => localDateKey(new Date()))

  useEffect(() => {
    let timer = 0

    const schedule = () => {
      timer = window.setTimeout(
        () => {
          setToday(localDateKey(new Date()))
          schedule()
        },
        millisecondsUntilTomorrow(new Date()) + 1000,
      )
    }

    schedule()

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        setToday(localDateKey(new Date()))
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  return today
}
