import { BACKUP_VERSION, readBackup, storeBackup, type Backup } from './backup'
import { notifyDataReplaced } from './dataEvents'
import { loadFavoriteExerciseKeys } from './favorites'
import {
  DriveError,
  beginLogin,
  consumeAuthCallback,
  createFile,
  deleteFile,
  downloadFile,
  forgetAccessToken,
  getSessionId,
  isConfigured,
  listFiles,
  logoutSession,
  setSessionId,
  updateFile,
  type DriveFile,
} from './googleDrive'
import { loadLoggedResults } from './loggedResults'
import { readQuarantine } from './persistence'
import { loadPlans } from './plans'
import { loadRoutines, loadSessions } from './routines'
import { loadProfile } from './profile'
import { pathOfAddress } from './publicAddress'
import { readAllRaw, restoreAllRaw, subscribeStorageWrites } from './storage'
import {
  emptyMeta,
  findProtectedIds,
  hashOf,
  mergeSync,
  readSyncMeta,
  sameMeta,
  touchMeta,
  type SyncData,
  type SyncMeta,
  type SyncSnapshot,
} from './syncMerge'
import {
  clearSyncState,
  loadSyncState,
  saveSyncState,
  type RemoteTag,
  type StoredSync,
} from './syncState'
import { upgradeBackupValue } from './upgrade/upgradeBackup'
import { isRecord } from './validators'

export type SyncStatus = 'off' | 'idle' | 'syncing' | 'needs-access' | 'error'
export type SyncError = 'cancelled' | 'network' | 'unreadable' | 'storage'
export type SyncState = {
  /** The build has sync backend configured. */
  available: boolean
  status: SyncStatus
  error: SyncError | null
  lastSyncedAt: string | null
  /** Local changes not uploaded yet. */
  pending: boolean
}

const DATA_KEYS = new Set([
  'routines',
  'sessions',
  'plans',
  'loggedResults',
  'favoriteExercises',
  'profile',
])
const LOCK_NAME = 'gimlagun-sync'
const TOUCH_DELAY_MS = 1000
const SYNC_DELAY_MS = 5000
/** Visiting or reconnecting does not sync again within this time, unless changes are waiting. */
const RECENT_MS = 30_000

class SyncFailure extends Error {
  readonly kind: 'unreadable' | 'storage'

  constructor(kind: 'unreadable' | 'storage') {
    super(kind)
    this.kind = kind
  }
}

type Outcome = 'done' | 'postponed' | 'skipped'

let status: SyncStatus | null = null
let error: SyncError | null = null
let snapshot: SyncState | null = null
const listeners = new Set<() => void>()

/** Bumped when sync is disconnected, so a run in flight knows it must write nothing. */
let generation = 0
let running: Promise<void> | null = null
let waitingForSafePath = false
let currentPath = typeof window === 'undefined' ? '/' : pathOfAddress(window.location.pathname)
let lastAttemptAt = 0
/** True while sync stores its own changes, which must not count as the user's. */
let storing = false

let touchTimer: ReturnType<typeof setTimeout> | undefined
let syncTimer: ReturnType<typeof setTimeout> | undefined
let starts = 0
let detach: (() => void) | null = null

function isAvailable(): boolean {
  return isConfigured()
}

function isOn(): boolean {
  return isAvailable() && loadSyncState() !== null
}

function ensureInit(): void {
  if (status === null) {
    status = isOn() ? 'needs-access' : 'off'
  }
}

function publish(): void {
  ensureInit()
  const stored = loadSyncState()
  const next: SyncState = {
    available: isAvailable(),
    status: status ?? 'off',
    error,
    lastSyncedAt: stored?.lastSyncedAt ?? null,
    pending: stored?.dirty ?? false,
  }

  if (
    snapshot &&
    (Object.keys(next) as (keyof SyncState)[]).every((k) => snapshot?.[k] === next[k])
  ) {
    return
  }

  snapshot = next
  for (const listener of [...listeners]) {
    listener()
  }
}

function setStatus(next: SyncStatus, nextError: SyncError | null = null): void {
  status = next
  error = nextError
  publish()
}

export function getSyncState(): SyncState {
  if (!snapshot) {
    publish()
  } else if (snapshot.available !== isAvailable()) {
    snapshot = { ...snapshot, available: isAvailable() }
  }

  return snapshot as SyncState
}

export function subscribeSync(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function isSyncSafePath(pathname: string): boolean {
  const segments = pathname.split('/').filter(Boolean)
  const [first = '', second = '', third = ''] = segments

  switch (segments.length) {
    case 0:
      return true
    case 1:
      return [
        'routines',
        'plans',
        'library',
        'settings',
        'profile',
        'data',
        'about',
        'privacy',
        'terms',
        'feedback',
      ].includes(first)
    case 2:
      return (
        (first === 'routines' && second !== 'new') ||
        (first === 'plans' && !['new', 'generate', 'import'].includes(second)) ||
        first === 'library'
      )
    case 3:
      return first === 'plans' && second === 'library' && third !== ''
    default:
      return false
  }
}

function readLocal(): SyncData {
  const profile = loadProfile()

  return {
    routines: loadRoutines(),
    sessions: loadSessions(),
    plans: loadPlans(),
    loggedResults: loadLoggedResults(),
    favorites: loadFavoriteExerciseKeys(),
    profile: profile ? [profile] : [],
  }
}

function touch(state: StoredSync, data: SyncData): SyncMeta {
  const quarantined = state.lastSyncedAt === null ? [] : readQuarantine()
  const since = Date.parse(state.lastSyncedAt ?? '')
  const recent = quarantined.filter((entry) => Date.parse(entry.at) > since)

  return touchMeta(state.meta, data, Date.now(), findProtectedIds(state.meta, data, recent))
}

/** Records local changes in the meta, so the next sync knows to upload them. */
function touchNow(): void {
  const state = loadSyncState()
  if (!state) {
    return
  }

  const meta = touch(state, readLocal())
  if (meta !== state.meta) {
    saveSyncState({ ...state, meta, dirty: true })
    publish()
  }
}

function toFileText(meta: SyncMeta, data: SyncData): string {
  return JSON.stringify({ app: 'gimlagun', kind: 'sync', version: 1, meta, data: toBackup(data) })
}

function parseFileText(text: string): SyncSnapshot | null {
  try {
    // A file written before the new blocks is converted whole, hashes of its items included.
    const file = upgradeBackupValue(JSON.parse(text) as unknown)
    if (!isRecord(file) || file.app !== 'gimlagun' || file.kind !== 'sync' || file.version !== 1) {
      return null
    }

    const meta = readSyncMeta(file.meta)
    const backup = readBackup(file.data)
    if (!meta || !backup) {
      return null
    }

    const { favorites = [], profile } = backup
    return { meta, data: { ...backup, favorites, profile: profile ? [profile] : [] } }
  } catch {
    return null
  }
}

function hasSession(): boolean {
  return getSessionId() !== null
}

function clearStoredSession(): void {
  setSessionId(null)
  const state = loadSyncState()
  if (state?.sessionId) {
    saveSyncState({ ...state, sessionId: null })
  }
}

async function cycle(alive: () => boolean): Promise<Outcome> {
  touchNow()
  if (!loadSyncState()) {
    return 'skipped'
  }

  const files = await listFiles()
  if (!alive()) {
    return 'skipped'
  }

  const known = loadSyncState()?.remote ?? null
  const single: DriveFile | null = files.length === 1 ? (files[0] ?? null) : null
  const unchanged = single !== null && known?.id === single.id && known.md5 === single.md5

  let remote: SyncSnapshot | null = null
  if (!unchanged) {
    for (const file of files) {
      const parsed = parseFileText(await downloadFile(file.id))
      if (!alive()) {
        return 'skipped'
      }
      if (!parsed) {
        throw new SyncFailure('unreadable')
      }
      remote = remote ? mergeSync(remote, parsed, { keepLocal: false }) : parsed
    }
  }

  // From here to the end of the step nothing is awaited: local data cannot change underneath.
  const state = loadSyncState()
  if (!alive() || !state) {
    return 'skipped'
  }

  const local = readLocal()
  const meta = touch(state, local)
  const merged = remote
    ? mergeSync({ data: local, meta }, remote, { keepLocal: state.lastSyncedAt === null })
    : { data: local, meta }
  const changed = remote !== null && hashOf(merged.data) !== hashOf(local)

  if (changed && !isSyncSafePath(currentPath)) {
    waitingForSafePath = true
    return 'postponed'
  }

  const needsUpload =
    files.length !== 1 ||
    (remote ? !sameMeta(merged.meta, remote.meta) : state.dirty || meta !== state.meta)

  storing = true
  try {
    const previous = readAllRaw()
    if (changed && !storeBackup(toBackup(merged.data))) {
      throw new SyncFailure('storage')
    }

    const saved = saveSyncState({
      ...state,
      meta: merged.meta,
      dirty: needsUpload,
      remote: needsUpload ? state.remote : (single ?? state.remote),
    })
    if (!saved) {
      restoreAllRaw(previous)
      throw new SyncFailure('storage')
    }
  } finally {
    storing = false
  }

  if (changed) {
    notifyDataReplaced()
  }

  let tag: RemoteTag | null = single ?? state.remote
  if (needsUpload) {
    const text = toFileText(merged.meta, merged.data)
    const oldest = files[0]
    const written = oldest ? await updateFile(oldest.id, text) : await createFile(text)
    if (!alive()) {
      return 'skipped'
    }

    tag = written
    for (const duplicate of files.slice(1)) {
      try {
        await deleteFile(duplicate.id)
      } catch {
        // The next sync merges and removes it again.
      }
      if (!alive()) {
        return 'skipped'
      }
    }
  }

  const current = loadSyncState()
  if (!current) {
    return 'skipped'
  }

  // Changes made while uploading stay pending.
  const latest = touch(current, readLocal())
  const finished = saveSyncState({
    ...current,
    meta: latest,
    remote: tag,
    dirty: !sameMeta(latest, merged.meta),
    lastSyncedAt: new Date().toISOString(),
  })
  if (!finished) {
    throw new SyncFailure('storage')
  }

  return 'done'
}

function toBackup(data: SyncData): Backup {
  const { profile, ...rest } = data

  return {
    app: 'gimlagun',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    ...rest,
    profile: profile[0] ?? null,
  }
}

async function withLock(manual: boolean, work: () => Promise<Outcome>): Promise<Outcome> {
  if (typeof navigator === 'undefined' || !navigator.locks) {
    return work()
  }

  return navigator.locks.request(LOCK_NAME, manual ? {} : { ifAvailable: true }, (lock) =>
    lock ? work() : Promise.resolve<Outcome>('skipped'),
  )
}

function showFailure(failure: unknown, manual: boolean): void {
  if (failure instanceof DriveError && failure.kind === 'needs-access') {
    clearStoredSession()
    setStatus('needs-access')
  } else if (failure instanceof SyncFailure) {
    setStatus('error', failure.kind)
  } else if (manual) {
    setStatus('error', 'network')
  } else {
    // Offline or a failing connection is not worth an error nobody asked for.
    setStatus('idle')
  }
}

async function execute(manual: boolean): Promise<void> {
  const mine = generation
  const alive = () => mine === generation && loadSyncState() !== null
  lastAttemptAt = Date.now()
  setStatus('syncing')

  try {
    const outcome = await withLock(manual, () => cycle(alive))
    if (!alive()) {
      return
    }

    setStatus('idle')
    if (outcome === 'done' && loadSyncState()?.dirty) {
      scheduleSync()
    }
  } catch (failure) {
    if (alive()) {
      showFailure(failure, manual)
    }
  }
}

function runSync(manual: boolean): Promise<void> {
  if (running) {
    return running
  }

  const job = execute(manual).finally(() => {
    running = null
  })
  running = job
  return job
}

/** A sync nobody tapped for: it never asks for access, and a missing token is only a status. */
function backgroundTry(): void {
  if (!isOn() || running) {
    return
  }

  if (!hasSession()) {
    setStatus('needs-access')
    return
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return
  }

  void runSync(false)
}

function scheduleSync(): void {
  clearTimeout(syncTimer)
  syncTimer = setTimeout(backgroundTry, SYNC_DELAY_MS)
}

function goOff(): void {
  generation += 1
  clearTimeout(touchTimer)
  clearTimeout(syncTimer)
  waitingForSafePath = false
  forgetAccessToken()
  setSessionId(null)
  setStatus('off')
}

function onSyncStateChanged(): void {
  const stored = loadSyncState()
  if (!stored && status !== 'off') {
    goOff()
  } else if (stored && status === 'off' && isAvailable()) {
    setSessionId(stored.sessionId)
    setStatus(stored.sessionId ? 'idle' : 'needs-access')
  } else {
    publish()
  }
}

function onVisible(): void {
  if (!isOn() || running) {
    return
  }

  if (loadSyncState()?.dirty || Date.now() - lastAttemptAt > RECENT_MS) {
    backgroundTry()
  }
}

function returnToUrl(): string {
  return `${window.location.origin}${window.location.pathname}${window.location.search}`
}

function attach(): () => void {
  const stopWrites = subscribeStorageWrites((key) => {
    if (key === 'sync') {
      onSyncStateChanged()
    } else if (!storing && DATA_KEYS.has(key) && isOn()) {
      clearTimeout(touchTimer)
      touchTimer = setTimeout(touchNow, TOUCH_DELAY_MS)
      scheduleSync()
    }
  })

  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === 'gimlagun:sync') {
      onSyncStateChanged()
    }
  }
  const onVisibility = () => {
    if (document.visibilityState === 'visible') {
      onVisible()
    }
  }

  window.addEventListener('storage', onStorage)
  window.addEventListener('online', onVisible)
  document.addEventListener('visibilitychange', onVisibility)

  if (isOn()) {
    const stored = loadSyncState()
    if (stored) {
      setSessionId(stored.sessionId)
    }
    ensureInit()

    const callback = consumeAuthCallback()
    if (callback) {
      if (callback.session && stored) {
        setSessionId(callback.session)
        saveSyncState({ ...stored, sessionId: callback.session })
        touchNow()
        void runSync(true)
      } else if (callback.error) {
        setStatus(stored?.sessionId ? 'error' : 'needs-access', 'cancelled')
      }
    } else {
      touchNow()
      if (!hasSession()) {
        setStatus('needs-access', error)
      } else {
        backgroundTry()
      }
    }
  }

  return () => {
    stopWrites()
    window.removeEventListener('storage', onStorage)
    window.removeEventListener('online', onVisible)
    document.removeEventListener('visibilitychange', onVisibility)
    clearTimeout(touchTimer)
    clearTimeout(syncTimer)
  }
}

export function startSync(): () => void {
  starts += 1
  if (starts === 1) {
    detach = attach()
  }

  let stopped = false
  return () => {
    if (stopped) {
      return
    }

    stopped = true
    starts -= 1
    if (starts === 0) {
      detach?.()
      detach = null
    }
  }
}

export function setSyncPath(pathname: string): void {
  currentPath = pathname
  if (waitingForSafePath && isSyncSafePath(pathname)) {
    waitingForSafePath = false
    backgroundTry()
  }
}

export function prepareConnect(): void {
  // No-op: login is a redirect to the worker.
}

export async function connectSync(): Promise<void> {
  ensureInit()
  if (!isAvailable()) {
    return
  }

  if (loadSyncState()) {
    return syncNow()
  }

  const stored = saveSyncState({
    connected: true,
    sessionId: null,
    meta: emptyMeta(),
    remote: null,
    dirty: false,
    lastSyncedAt: null,
  })
  if (!stored) {
    setStatus('off', 'storage')
    return
  }

  beginLogin(returnToUrl())
}

export async function syncNow(): Promise<void> {
  ensureInit()
  if (!isOn()) {
    return
  }

  if (running) {
    return running
  }

  if (!hasSession()) {
    beginLogin(returnToUrl())
    return
  }

  await runSync(true)
}

export function disconnectSync(): void {
  generation += 1
  clearTimeout(touchTimer)
  clearTimeout(syncTimer)
  waitingForSafePath = false
  void logoutSession()
  clearSyncState()
  setStatus('off')
}

export async function deleteCloudCopy(): Promise<boolean> {
  ensureInit()
  if (!isOn()) {
    return false
  }

  if (!hasSession()) {
    beginLogin(returnToUrl())
    return false
  }

  await running?.catch(() => {})
  const mine = generation
  setStatus('syncing')

  try {
    for (const file of await listFiles()) {
      await deleteFile(file.id)
    }
  } catch (failure) {
    showFailure(failure, true)
    return false
  }

  if (mine !== generation) {
    return false
  }

  disconnectSync()
  return true
}
