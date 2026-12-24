import { useSyncExternalStore } from 'react'
import { getSyncState, subscribeSync, type SyncState } from '@/lib/sync'

export function useSync(): SyncState {
  return useSyncExternalStore(subscribeSync, getSyncState)
}
