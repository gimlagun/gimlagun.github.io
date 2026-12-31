import { useSyncExternalStore } from 'react'
import {
  installWay,
  isInstallInvitable,
  subscribeToInstallPrompt,
  type InstallWay,
} from '@/lib/installPrompt'

/** How to install the app here, or null in the HTML that the build writes for every browser. */
export function useInstallWay(): InstallWay | null {
  return useSyncExternalStore<InstallWay | null>(subscribeToInstallPrompt, installWay, () => null)
}

/** Whether the home may invite to install in this browser. */
export function useInstallInvitable(): boolean {
  return useSyncExternalStore(subscribeToInstallPrompt, isInstallInvitable, () => false)
}
