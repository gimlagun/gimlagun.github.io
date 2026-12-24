import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { setSyncPath, startSync } from '@/lib/sync'

/** Keeps sync running for the whole app and tells it which screen is open. */
export function SyncRunner() {
  const { pathname } = useLocation()

  useEffect(() => startSync(), [])
  useEffect(() => setSyncPath(pathname), [pathname])

  return null
}
