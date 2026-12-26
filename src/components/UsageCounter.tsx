import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { countScreen } from '@/lib/usage'

/** Counts each screen that is opened. It renders nothing. */
export function UsageCounter() {
  const { pathname } = useLocation()

  useEffect(() => countScreen(pathname), [pathname])

  return null
}
