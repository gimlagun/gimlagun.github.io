import { useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { getSyncState, subscribeSync, type SyncState } from '@/lib/sync'

export function useSync(): SyncState {
  return useSyncExternalStore(subscribeSync, getSyncState, getSyncState)
}

/** What the user should notice about sync. A closed Google window is not a failure to report. */
export function useSyncAttention(): 'pending' | 'error' | null {
  const { status, error, pending } = useSync()

  if (status === 'off') {
    return null
  }
  if (status === 'error' && error !== 'cancelled') {
    return 'error'
  }
  return pending ? 'pending' : null
}

/** The state of sync in words; null when it is off and nothing went wrong. */
export function useSyncMessage(): string | null {
  const { t } = useTranslation()
  const { status, error, pending } = useSync()

  if (error) {
    return t(`sync.errors.${error}`)
  }

  switch (status) {
    case 'off':
      return null
    case 'needs-access':
      return pending ? t('sync.pending') : t('sync.needsAccess')
    case 'syncing':
      return t('sync.syncing')
    default:
      return pending ? t('sync.pending') : t('sync.upToDate')
  }
}
