import { readJson, removeStored, writeJson } from './storage'
import { readSyncMeta, type SyncMeta } from './syncMerge'
import { isRecord } from './validators'

const SYNC_KEY = 'sync'

/** The cloud file as this device last saw it. */
export type RemoteTag = { id: string; md5: string }

export type StoredSync = {
  connected: true
  /** Opaque worker session id (revocable server-side). Kept to allow silent autosync. */
  sessionId: string | null
  meta: SyncMeta
  remote: RemoteTag | null
  /** Local changes the cloud file may not have yet. */
  dirty: boolean
  lastSyncedAt: string | null
}

/** The stored sync state, or null when sync is off or the stored value is unreadable. */
export function loadSyncState(): StoredSync | null {
  const stored = readJson<unknown>(SYNC_KEY, null)
  if (!isRecord(stored) || stored.connected !== true) {
    return null
  }

  const meta = readSyncMeta(stored.meta)
  const remote = stored.remote
  if (
    !meta ||
    !(stored.sessionId === null || typeof stored.sessionId === 'string') ||
    typeof stored.dirty !== 'boolean' ||
    !(stored.lastSyncedAt === null || typeof stored.lastSyncedAt === 'string') ||
    !(
      remote === null ||
      (isRecord(remote) && typeof remote.id === 'string' && typeof remote.md5 === 'string')
    )
  ) {
    return null
  }

  return {
    connected: true,
    sessionId: stored.sessionId,
    meta,
    remote: remote === null ? null : { id: String(remote.id), md5: String(remote.md5) },
    dirty: stored.dirty,
    lastSyncedAt: stored.lastSyncedAt,
  }
}

export function saveSyncState(state: StoredSync): boolean {
  return writeJson(SYNC_KEY, state)
}

export function clearSyncState(): void {
  removeStored(SYNC_KEY)
}
