import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyData, emptyMeta, hashOf, touchMeta, type SyncData } from './syncMerge'
import { finishedOn, libraryAsSaved } from './upgrade/fixtures'
import { testPlan } from '@/test/plans'
import type { Routine } from './routines'
import type { TrainingPlan } from './plans'

const FILE_NAME = 'gimlagun-sync.json'
const SYNC_API = 'https://sync.test'

type DriveFileRecord = { id: string; content: string; createdTime: number }

/** A Drive app folder in memory, served through a stubbed fetch. */
const drive = {
  files: new Map<string, DriveFileRecord>(),
  writes: 0,
  counter: 0,
  /** Applies the next write but answers with a network failure, like a lost response. */
  loseNextWriteResponse: false,
  unauthorized: false,
  /** Runs before a download is answered. */
  onDownload: null as (() => void) | null,
  /** Runs while an upload is being applied. */
  onWrite: null as (() => void) | null,
  listCalls: 0,
}

const worker = {
  tokenRequests: 0,
  logoutRequests: 0,
  failToken: false,
  invalidSession: false,
}

function resetDrive(): void {
  drive.files.clear()
  drive.writes = 0
  drive.counter = 0
  drive.loseNextWriteResponse = false
  drive.unauthorized = false
  drive.onDownload = null
  drive.onWrite = null
  drive.listCalls = 0
  worker.tokenRequests = 0
  worker.logoutRequests = 0
  worker.failToken = false
  worker.invalidSession = false
}

function addFile(content: string): string {
  drive.counter += 1
  const id = `file-${drive.counter}`
  drive.files.set(id, { id, content, createdTime: drive.counter })
  return id
}

function md5(content: string): string {
  return `md5-${hashOf(content)}`
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status })
}

function multipartContent(body: string): string {
  const boundary = /^--(\S+)/.exec(body)?.[1] ?? ''
  const media = body.split(`--${boundary}`)[2] ?? ''
  return media.slice(media.indexOf('\r\n\r\n') + 4, media.lastIndexOf('\r\n'))
}

function fakeFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const url = new URL(String(input))
  const method = init.method ?? 'GET'
  const headers = init.headers as Record<string, string>

  if (url.origin === SYNC_API) {
    if (url.pathname === '/auth/token' && method === 'POST') {
      worker.tokenRequests += 1
      if (worker.invalidSession) {
        return Promise.resolve(json({ error: 'invalid_session' }, 401))
      }
      if (worker.failToken) {
        return Promise.resolve(json({ error: 'server_error' }, 500))
      }
      return Promise.resolve(json({ access_token: 'token-1', expires_in: 3600 }))
    }
    if (url.pathname === '/auth/logout' && method === 'POST') {
      worker.logoutRequests += 1
      return Promise.resolve(json({ ok: true }))
    }
    return Promise.resolve(json({ error: 'not_found' }, 404))
  }

  if (drive.unauthorized || headers.Authorization !== 'Bearer token-1') {
    return Promise.resolve(json({}, 401))
  }

  const write = (id: string, content: string): Response => {
    drive.writes += 1
    drive.onWrite?.()
    const record = drive.files.get(id) ?? { id, content, createdTime: ++drive.counter }
    record.content = content
    drive.files.set(id, record)
    if (drive.loseNextWriteResponse) {
      drive.loseNextWriteResponse = false
      throw new TypeError('network')
    }
    return json({ id, md5Checksum: md5(content) })
  }

  const id = url.pathname.split('/').pop() ?? ''
  const upload = url.pathname.includes('/upload/')

  if (method === 'GET' && url.searchParams.get('alt') === 'media') {
    drive.onDownload?.()
    const file = drive.files.get(id)
    return Promise.resolve(file ? new Response(file.content) : json({}, 404))
  }

  if (method === 'GET') {
    drive.listCalls += 1
    expect(url.searchParams.get('spaces')).toBe('appDataFolder')
    expect(url.searchParams.get('q')).toBe(`name='${FILE_NAME}'`)
    const files = [...drive.files.values()]
      .sort((a, b) => a.createdTime - b.createdTime)
      .map((file) => ({
        id: file.id,
        md5Checksum: md5(file.content),
        createdTime: file.createdTime,
      }))
    return Promise.resolve(json({ files }))
  }

  try {
    if (method === 'POST' && upload) {
      expect(String(init.body)).toContain('"parents":["appDataFolder"]')
      return Promise.resolve(write(`file-${++drive.counter}`, multipartContent(String(init.body))))
    }
    if (method === 'PATCH' && upload) {
      return Promise.resolve(write(id, String(init.body)))
    }
  } catch (failure) {
    return Promise.reject(failure instanceof Error ? failure : new Error('network'))
  }

  if (method === 'DELETE') {
    drive.files.delete(id)
    return Promise.resolve(new Response(null, { status: 204 }))
  }

  return Promise.resolve(json({}, 400))
}

function routine(id: string, name = id): Routine {
  return {
    id,
    name,
    description: '',
    blocks: [],
    libraryRoutineId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

const plan: TrainingPlan = {
  id: 'plan-1',
  name: 'Plan',
  description: '',
  routineIds: [],
  timesPerWeek: 3,
  currentSince: '2026-01-01T00:00:00.000Z',
  generator: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const devices = new Map<string, Record<string, string>>()
let currentDevice = 'A'
let stops: (() => void)[] = []

function rawStorage(): Record<string, string> {
  const values: Record<string, string> = {}
  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index) ?? ''
    values[key] = window.localStorage.getItem(key) ?? ''
  }
  return values
}

/** Loads a fresh copy of the app, as after a reload, with the given device's storage. */
async function boot() {
  vi.resetModules()
  // Sequential: vite-node can deadlock on parallel imports of modules that import each other.
  const sync = await import('./sync')
  const routines = await import('./routines')
  const plans = await import('./plans')
  const backup = await import('./backup')
  const state = await import('./syncState')
  const favorites = await import('./favorites')
  const dataEvents = await import('./dataEvents')
  const profile = await import('./profile')
  const driveApi = await import('./googleDrive')
  return { sync, routines, plans, backup, state, favorites, dataEvents, profile, driveApi }
}

type App = Awaited<ReturnType<typeof boot>>

async function device(name: string): Promise<App> {
  devices.set(currentDevice, rawStorage())
  window.localStorage.clear()
  for (const [key, value] of Object.entries(devices.get(name) ?? {})) {
    window.localStorage.setItem(key, value)
  }
  currentDevice = name
  return boot()
}

/** Simulates a completed worker login for a fresh device. */
async function connect(app: App): Promise<void> {
  const calls: string[] = []
  ;(window as unknown as { __syncNavigate?: (url: string) => void }).__syncNavigate = (url) => {
    calls.push(url)
  }
  try {
    await app.sync.connectSync()
  } finally {
    delete (window as unknown as { __syncNavigate?: (url: string) => void }).__syncNavigate
  }
  if (calls.length > 0) {
    const state = app.state.loadSyncState()
    if (state) {
      app.state.saveSyncState({ ...state, sessionId: 'session-1' })
    }
    app.driveApi.setSessionId('session-1')
    await app.sync.syncNow()
  }
}

const ids = (app: App) => app.routines.loadRoutines().map((item) => item.id)
const cloudRoutines = () =>
  [...drive.files.values()].flatMap((file) =>
    (JSON.parse(file.content) as { data: { routines: Routine[] } }).data.routines.map(
      (item) => item.id,
    ),
  )

beforeEach(() => {
  resetDrive()
  devices.clear()
  currentDevice = 'A'
  vi.stubEnv('VITE_SYNC_API_URL', SYNC_API)
  vi.stubGlobal('fetch', vi.fn(fakeFetch))
  window.history.replaceState({}, '', '/')
})

afterEach(() => {
  for (const stop of stops) {
    stop()
  }
  stops = []
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  window.history.replaceState({}, '', '/')
})

describe('connecting and syncing', () => {
  it('unites the data of two devices on the first sync and keeps them in step', async () => {
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])
    a.favorites.saveFavoriteExerciseKeys(['squat'])
    await connect(a)

    expect(a.sync.getSyncState()).toMatchObject({ status: 'idle', error: null, pending: false })
    expect(a.sync.getSyncState().lastSyncedAt).not.toBeNull()
    expect(cloudRoutines()).toEqual(['r1'])
    const b = await device('B')
    b.routines.saveRoutines([routine('r2')])
    await connect(b)
    expect(ids(b).sort()).toEqual(['r1', 'r2'])
    expect(b.favorites.loadFavoriteExerciseKeys()).toEqual(['squat'])

    const a2 = await device('A')
    expect(a2.sync.getSyncState().status).toBe('needs-access')
    a2.driveApi.setSessionId('session-1')
    await a2.sync.syncNow()
    expect(ids(a2).sort()).toEqual(['r1', 'r2'])
  })

  it('carries the profile and its removal to the other device', async () => {
    const a = await device('A')
    a.profile.updateProfile({ easeOn: ['jumping'] })
    await connect(a)
    const b = await device('B')
    await connect(b)
    expect(b.profile.loadProfile()?.easeOn).toEqual(['jumping'])

    b.profile.clearProfile()
    await b.sync.syncNow()
    const a2 = await device('A')
    a2.driveApi.setSessionId('session-1')
    await a2.sync.syncNow()
    expect(a2.profile.loadProfile()).toBeNull()
  })

  it('propagates an edit and a delete, telling the screens that the data was replaced', async () => {
    const a = await device('A')
    a.routines.saveRoutines([routine('r1'), routine('r2')])
    await connect(a)
    const b = await device('B')
    await connect(b)

    const a2 = await device('A')
    a2.driveApi.setSessionId('session-1')
    a2.routines.saveRoutines([
      { ...routine('r1', 'Renamed'), updatedAt: '2026-02-01T00:00:00.000Z' },
    ])
    await a2.sync.syncNow()
    expect(a2.sync.getSyncState().pending).toBe(false)

    const b2 = await device('B')
    b2.driveApi.setSessionId('session-1')
    const replaced = vi.fn()
    b2.dataEvents.subscribeDataReplaced(replaced)
    await b2.sync.syncNow()

    expect(b2.routines.loadRoutines().map((item) => item.name)).toEqual(['Renamed'])
    expect(replaced).toHaveBeenCalledTimes(1)
  })

  it('settles once two devices with their own order have the same data', async () => {
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])
    await connect(a)
    const b = await device('B')
    b.routines.saveRoutines([routine('r2')])
    await connect(b)
    const writes = drive.writes

    const a2 = await device('A')
    a2.driveApi.setSessionId('session-1')
    await a2.sync.syncNow()
    const b2 = await device('B')
    b2.driveApi.setSessionId('session-1')
    await b2.sync.syncNow()

    expect(drive.writes).toBe(writes)
  })

  it('does not upload again when nothing changed', async () => {
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])
    await connect(a)
    const writes = drive.writes

    await a.sync.syncNow()

    expect(drive.writes).toBe(writes)
  })

  it('runs one sync at a time and leaves changes made meanwhile pending', async () => {
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])
    await connect(a)

    a.routines.saveRoutines([routine('r1'), routine('r2')])
    const lists = drive.listCalls
    drive.onWrite = () => a.routines.saveRoutines([routine('r1'), routine('r2'), routine('r3')])
    await Promise.all([a.sync.syncNow(), a.sync.syncNow()])

    expect(drive.listCalls).toBe(lists + 1)
    expect(cloudRoutines().sort()).toEqual(['r1', 'r2'])
    expect(a.sync.getSyncState().pending).toBe(true)

    drive.onWrite = null
    await a.sync.syncNow()
    expect(cloudRoutines().sort()).toEqual(['r1', 'r2', 'r3'])
    expect(a.sync.getSyncState().pending).toBe(false)
  })

  it('merges duplicate files into the oldest and deletes the others', async () => {
    const contents: string[] = []
    for (const [name, routineId] of [
      ['A', 'r1'],
      ['B', 'r2'],
    ] as const) {
      const app = await device(name)
      app.routines.saveRoutines([routine(routineId)])
      await connect(app)
      contents.push([...drive.files.values()][0]?.content ?? '')
      resetDrive()
    }
    const oldest = addFile(contents[0] ?? '')
    addFile(contents[1] ?? '')

    const c = await device('C')
    await connect(c)

    expect(ids(c).sort()).toEqual(['r1', 'r2'])
    expect([...drive.files.keys()]).toEqual([oldest])
    expect(cloudRoutines().sort()).toEqual(['r1', 'r2'])
  })

  it('repairs itself when an upload was applied but its answer was lost', async () => {
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])
    drive.loseNextWriteResponse = true
    await connect(a)
    expect(a.sync.getSyncState()).toMatchObject({
      status: 'error',
      error: 'network',
      pending: true,
    })
    expect(cloudRoutines()).toEqual(['r1'])

    const writes = drive.writes
    await a.sync.syncNow()

    expect(a.sync.getSyncState()).toMatchObject({ status: 'idle', pending: false })
    expect(drive.writes).toBe(writes)
  })
})

describe('a cloud file from before the new blocks', () => {
  const T0 = Date.UTC(2025, 3, 1)
  const oldRoutines = libraryAsSaved().slice(0, 3)
  const oldSessions = oldRoutines.slice(0, 2).map((saved) => finishedOn(saved))
  const oldData = { ...emptyData(), routines: oldRoutines, sessions: oldSessions }
  const oldMeta = touchMeta(emptyMeta(), oldData as unknown as SyncData, T0)

  /** What the old app uploaded. */
  const oldFile = () =>
    JSON.stringify({
      app: 'gimlagun',
      kind: 'sync',
      version: 1,
      meta: oldMeta,
      data: {
        app: 'gimlagun',
        version: 6,
        exportedAt: '2025-04-01T00:00:00.000Z',
        routines: oldRoutines,
        sessions: oldSessions,
        plans: [],
        loggedResults: [],
        favorites: [],
        profile: null,
      },
    })

  it('is read as it is: nothing is lost, and no item counts as an edit', async () => {
    addFile(oldFile())
    const a = await device('A')

    // This device has the same data, written by the old app, and has synced it once.
    window.localStorage.setItem('gimlagun:routines', JSON.stringify(oldRoutines))
    window.localStorage.setItem('gimlagun:sessions', JSON.stringify(oldSessions))
    a.state.saveSyncState({
      connected: true,
      sessionId: 'session-1',
      meta: oldMeta,
      remote: null,
      dirty: false,
      lastSyncedAt: '2025-04-01T00:00:00.000Z',
    })
    // What the app does when it starts.
    const { upgradeStoredData } = await import('./upgrade/upgradeStorage')
    expect(upgradeStoredData()).toBe('done')

    a.driveApi.setSessionId('session-1')
    await a.sync.syncNow()

    expect(a.sync.getSyncState()).toMatchObject({ status: 'idle', error: null, pending: false })
    expect(ids(a)).toEqual(oldRoutines.map((saved) => saved.id))
    expect(a.routines.loadSessions().map((session) => session.id)).toEqual(
      oldSessions.map((session) => session.id),
    )
    expect(
      a.routines.loadRoutines().every((saved) => saved.blocks.every((b) => 'format' in b)),
    ).toBe(true)
    // The change times are those of the old file: nobody edited anything.
    const meta = a.state.loadSyncState()?.meta
    for (const saved of oldRoutines) {
      expect(meta?.routines[saved.id]?.t).toBe(oldMeta.routines[saved.id]?.t)
    }
    for (const session of oldSessions) {
      expect(meta?.sessions[session.id]?.t).toBe(oldMeta.sessions[session.id]?.t)
    }
    // What went up is the new model, and the same routines.
    expect(cloudRoutines()).toEqual(ids(a))
  })

  it('goes on syncing when it has plans with weekdays, which are left out', async () => {
    const oldPlan = {
      id: 'old-plan',
      name: 'Old plan',
      description: '',
      startDate: '2025-03-03',
      days: [{ weekday: 1, routineId: oldRoutines[0]?.id ?? null }],
      status: 'active',
      generator: null,
      createdAt: '2025-03-01T00:00:00.000Z',
      updatedAt: '2025-03-01T00:00:00.000Z',
    }
    const file = JSON.parse(oldFile()) as { meta: unknown; data: { plans: unknown[] } }
    file.data.plans = [oldPlan]
    file.meta = touchMeta(emptyMeta(), { ...oldData, plans: [oldPlan] } as unknown as SyncData, T0)
    addFile(JSON.stringify(file))

    const a = await device('A')
    window.localStorage.setItem('gimlagun:plans', JSON.stringify([oldPlan]))
    a.routines.saveRoutines([routine('mine')])
    await connect(a)

    expect(a.sync.getSyncState()).toMatchObject({ status: 'idle', error: null, pending: false })
    expect(ids(a).sort()).toEqual(['mine', ...oldRoutines.map((saved) => saved.id)].sort())
    expect(a.routines.loadSessions()).toHaveLength(oldSessions.length)
    expect(a.plans.loadPlans()).toEqual([])

    // A new plan reaches the other device.
    a.plans.savePlans([testPlan({ id: 'new-plan', routineIds: ['mine'] })])
    await a.sync.syncNow()
    const b = await device('B')
    await connect(b)
    expect(b.sync.getSyncState()).toMatchObject({ status: 'idle', error: null })
    expect(b.plans.loadPlans().map((plan) => plan.id)).toEqual(['new-plan'])
    expect(ids(b)).toContain('mine')
  })

  it('is read by a device with nothing yet, which keeps the whole history', async () => {
    addFile(oldFile())
    const b = await device('B')
    await connect(b)

    expect(ids(b).sort()).toEqual(oldRoutines.map((saved) => saved.id).sort())
    expect(b.routines.loadSessions()).toHaveLength(oldSessions.length)
    expect(b.routines.loadSessions().flatMap((session) => session.items)).toHaveLength(
      oldSessions.flatMap((session) => session.items).length,
    )
  })
})

describe('protecting the data', () => {
  it('never overwrites a cloud file it cannot read', async () => {
    const garbage = '{"app":"gimlagun","kind":"sync","version":9}'
    addFile(garbage)
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])

    await connect(a)

    expect(a.sync.getSyncState()).toMatchObject({ status: 'error', error: 'unreadable' })
    expect(drive.writes).toBe(0)
    expect([...drive.files.values()][0]?.content).toBe(garbage)
    expect(ids(a)).toEqual(['r1'])
  })

  it('rolls back and uploads nothing when the data does not fit', async () => {
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])
    a.plans.savePlans([plan])
    await connect(a)

    const b = await device('B')
    b.routines.saveRoutines([routine('r2')])
    const setItem = window.localStorage.setItem.bind(window.localStorage)
    vi.spyOn(window.localStorage, 'setItem').mockImplementation((key, value) => {
      if (key === 'gimlagun:plans') {
        throw new DOMException('full', 'QuotaExceededError')
      }
      setItem(key, value)
    })
    const writes = drive.writes

    await connect(b)

    expect(b.sync.getSyncState()).toMatchObject({ status: 'error', error: 'storage' })
    expect(ids(b)).toEqual(['r2'])
    expect(drive.writes).toBe(writes)
  })

  it('leaves the cloud copy alone when all data is deleted', async () => {
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])
    await connect(a)
    const stop = a.sync.startSync()
    stops.push(stop)
    const before = [...drive.files.values()][0]?.content

    a.backup.deleteAllData()

    expect(a.sync.getSyncState().status).toBe('off')
    expect(a.state.loadSyncState()).toBeNull()
    expect([...drive.files.values()][0]?.content).toBe(before)
    expect(drive.writes).toBe(1)
  })

  it('writes nothing back when disconnected during a sync', async () => {
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])
    await connect(a)

    const b = await device('B')
    b.routines.saveRoutines([routine('r2')])
    const writes = drive.writes
    drive.onDownload = () => b.sync.disconnectSync()

    await connect(b)

    expect(ids(b)).toEqual(['r2'])
    expect(b.state.loadSyncState()).toBeNull()
    expect(b.sync.getSyncState().status).toBe('off')
    expect(drive.writes).toBe(writes)
    expect(worker.logoutRequests).toBe(1)
  })

  it('waits for a safe route before replacing data', async () => {
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])
    await connect(a)

    const b = await device('B')
    await connect(b)
    const a2 = await device('A')
    a2.driveApi.setSessionId('session-1')
    a2.routines.saveRoutines([routine('r1'), routine('r2')])
    await a2.sync.syncNow()

    const b2 = await device('B')
    b2.driveApi.setSessionId('session-1')
    stops.push(b2.sync.startSync())
    b2.sync.setSyncPath('/routines/r1/edit')
    await b2.sync.syncNow()
    expect(ids(b2)).toEqual(['r1'])

    b2.sync.setSyncPath('/routines')
    await vi.waitFor(() => expect(ids(b2).sort()).toEqual(['r1', 'r2']))
  })
})

describe('access', () => {
  it('redirects to login and stays off when the first connect is cancelled', async () => {
    const a = await device('A')
    const calls: string[] = []
    ;(window as unknown as { __syncNavigate?: (url: string) => void }).__syncNavigate = (url) => {
      calls.push(url)
    }
    await a.sync.connectSync()
    delete (window as unknown as { __syncNavigate?: (url: string) => void }).__syncNavigate
    expect(calls.length).toBeGreaterThan(0)
    expect(calls[0]).toContain('/auth/login')

    // Simulate callback with error.
    window.history.replaceState({}, '', '/data#error=access_denied')
    stops.push(a.sync.startSync())

    expect(a.sync.getSyncState()).toMatchObject({ status: 'needs-access', error: 'cancelled' })
    expect(a.state.loadSyncState()?.sessionId).toBeNull()
  })

  it('stays connected when a later login is cancelled', async () => {
    const a = await device('A')
    await connect(a)

    const b = await device('A')
    b.sync.setSyncPath('/data')
    window.history.replaceState({}, '', '/data#error=access_denied')
    stops.push(b.sync.startSync())

    expect(b.sync.getSyncState()).toMatchObject({ status: 'error', error: 'cancelled' })
    expect(b.state.loadSyncState()).not.toBeNull()
  })

  it('asks for access again after the session becomes invalid', async () => {
    const a = await device('A')
    await connect(a)
    worker.invalidSession = true
    a.driveApi.forgetAccessToken()

    await a.sync.syncNow()

    expect(a.sync.getSyncState().status).toBe('needs-access')
    expect(a.state.loadSyncState()?.sessionId).toBeNull()
  })

  it('never redirects to login from a background trigger', async () => {
    vi.useFakeTimers()
    const a = await device('A')
    await connect(a)
    const b = await device('A')
    const navCalls: string[] = []
    ;(window as unknown as { __syncNavigate?: (url: string) => void }).__syncNavigate = (url) => {
      navCalls.push(url)
    }
    stops.push(b.sync.startSync())

    b.routines.saveRoutines([routine('r1')])
    await vi.advanceTimersByTimeAsync(10_000)
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('online'))
    delete (window as unknown as { __syncNavigate?: (url: string) => void }).__syncNavigate

    expect(navCalls).toHaveLength(0)
  })

  it('uploads changes by itself a few seconds after they are made, with a session', async () => {
    vi.useFakeTimers()
    const a = await device('A')
    await connect(a)
    stops.push(a.sync.startSync())
    await vi.advanceTimersByTimeAsync(100)
    const writes = drive.writes

    a.routines.saveRoutines([routine('r1')])
    await vi.advanceTimersByTimeAsync(7000)

    expect(drive.writes).toBe(writes + 1)
    expect(a.sync.getSyncState()).toMatchObject({ status: 'idle', pending: false })
    expect(cloudRoutines()).toEqual(['r1'])
  })

  it('does nothing at all while off', async () => {
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])
    stops.push(a.sync.startSync(), a.sync.startSync())
    a.routines.saveRoutines([routine('r2')])
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('online'))

    expect(fetch).not.toHaveBeenCalled()
    expect(a.sync.getSyncState()).toMatchObject({ available: true, status: 'off' })
  })

  it('is unavailable without a sync api url', async () => {
    vi.stubEnv('VITE_SYNC_API_URL', '')
    const a = await device('A')

    await a.sync.connectSync()

    expect(a.sync.getSyncState()).toMatchObject({ available: false, status: 'off' })
  })
})

describe('deleting the cloud copy', () => {
  it('removes the files and disconnects', async () => {
    const a = await device('A')
    await connect(a)

    expect(await a.sync.deleteCloudCopy()).toBe(true)

    expect(drive.files.size).toBe(0)
    expect(a.state.loadSyncState()).toBeNull()
    expect(a.sync.getSyncState().status).toBe('off')
  })

  it('stays connected when it fails', async () => {
    const a = await device('A')
    await connect(a)
    vi.mocked(fetch).mockImplementation((input: RequestInfo | URL) => {
      const url = new URL(String(input))
      if (url.origin === SYNC_API) {
        return Promise.resolve(json({ access_token: 'token-1', expires_in: 3600 }))
      }
      return Promise.reject(new TypeError('offline'))
    })

    expect(await a.sync.deleteCloudCopy()).toBe(false)

    expect(a.state.loadSyncState()).not.toBeNull()
    expect(a.sync.getSyncState().status).toBe('error')
  })
})
