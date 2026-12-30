import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { launchPath } from '@/lib/launch'

type LaunchQueue = {
  setConsumer: (consumer: (launch: { targetURL?: string }) => void) => void
}

/**
 * Opens the screen of a shortcut or a link when the installed app is already open. The manifest
 * asks for `focus-existing`, so the browser does not load the page again and a workout goes on.
 */
export function AppLaunches() {
  const navigate = useNavigate()

  useEffect(() => {
    const queue = (window as Window & { launchQueue?: LaunchQueue }).launchQueue
    queue?.setConsumer(({ targetURL }) => {
      const path = launchPath(targetURL)
      if (path) void navigate(path)
    })
  }, [navigate])

  return null
}
