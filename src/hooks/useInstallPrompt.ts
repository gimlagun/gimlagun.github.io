import { useSyncExternalStore } from 'react'
import { isInstallAvailable, promptInstall, subscribeToInstallPrompt } from '@/lib/installPrompt'

/** Whether the app can be installed right now, plus the action to do it. */
export function useInstallPrompt() {
  return {
    canInstall: useSyncExternalStore(subscribeToInstallPrompt, isInstallAvailable),
    promptInstall,
  }
}
