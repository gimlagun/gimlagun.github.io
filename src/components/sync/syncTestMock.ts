import { vi } from 'vitest'
import type { SyncState } from '@/lib/sync'

/** A controllable stand-in for `@/lib/sync`. Used inside `vi.mock('@/lib/sync', ...)`. */
export function createSyncMock(initial: Partial<SyncState> = {}) {
  const listeners = new Set<() => void>()
  let state: SyncState = {
    available: true,
    status: 'off',
    error: null,
    lastSyncedAt: null,
    pending: false,
    ...initial,
  }

  return {
    setState(next: Partial<SyncState>) {
      state = { ...state, ...next }
      for (const listener of listeners) {
        listener()
      }
    },
    getSyncState: () => state,
    subscribeSync: (listener: () => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    prepareConnect: vi.fn(),
    connectSync: vi.fn(async () => undefined),
    syncNow: vi.fn(async () => undefined),
    disconnectSync: vi.fn(),
    deleteCloudCopy: vi.fn(async () => true),
    startSync: vi.fn(() => () => undefined),
    setSyncPath: vi.fn(),
  }
}
