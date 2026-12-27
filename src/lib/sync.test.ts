import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { hashOf } from './syncMerge'
import type { Routine } from './routines'
import type { TrainingPlan } from './plans'

const SCOPE = 'https://www.googleapis.com/auth/drive.appdata'
const FILE_NAME = 'gimlagun-sync.json'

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

function resetDrive(): void {
  drive.files.clear()
  drive.writes = 0
  drive.counter = 0
  drive.loseNextWriteResponse = false
  drive.unauthorized = false
  drive.onDownload = null
  drive.onWrite = null
  drive.listCalls = 0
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

type GrantMode = 'grant' | 'cancel' | 'unticked'
const google = { requests: 0, mode: 'grant' as GrantMode, revoked: [] as string[] }

function installGoogle(): void {
  Object.defineProperty(window, 'google', {
    configurable: true,
    value: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            callback: (response: object) => void
            error_callback: () => void
          }) => ({
            requestAccessToken: () => {
              google.requests += 1
              void Promise.resolve().then(() => {
                if (google.mode === 'cancel') {
                  config.error_callback()
                } else {
                  config.callback({
                    access_token: 'token-1',
                    expires_in: 3600,
                    scope: google.mode === 'grant' ? SCOPE : 'openid',
                  })
                }
              })
            },
          }),
          revoke: (token: string) => google.revoked.push(token),
        },
      },
    },
  })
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
  startDate: '2026-01-05',
  days: [],
  status: 'active',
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
  return { sync, routines, plans, backup, state, favorites, dataEvents, profile }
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
  google.requests = 0
  google.mode = 'grant'
  google.revoked = []
  installGoogle()
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'client-id')
  vi.stubGlobal('fetch', vi.fn(fakeFetch))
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
  Reflect.deleteProperty(window, 'google')
  document.head.querySelectorAll('script').forEach((script) => script.remove())
})

describe('connecting and syncing', () => {
  it('unites the data of two devices on the first sync and keeps them in step', async () => {
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])
    a.favorites.saveFavoriteExerciseKeys(['squat'])
    await a.sync.connectSync()

    expect(a.sync.getSyncState()).toMatchObject({ status: 'idle', error: null, pending: false })
    expect(a.sync.getSyncState().lastSyncedAt).not.toBeNull()
    expect(cloudRoutines()).toEqual(['r1'])
    const b = await device('B')
    b.routines.saveRoutines([routine('r2')])
    await b.sync.connectSync()
    expect(ids(b).sort()).toEqual(['r1', 'r2'])
    expect(b.favorites.loadFavoriteExerciseKeys()).toEqual(['squat'])

    const a2 = await device('A')
    expect(a2.sync.getSyncState().status).toBe('needs-access')
    await a2.sync.syncNow()
    expect(ids(a2).sort()).toEqual(['r1', 'r2'])
  })

  it('carries the profile and its removal to the other device', async () => {
    const a = await device('A')
    a.profile.updateProfile({ easeOn: ['jumping'] })
    await a.sync.connectSync()
    const b = await device('B')
    await b.sync.connectSync()
    expect(b.profile.loadProfile()?.easeOn).toEqual(['jumping'])

    b.profile.clearProfile()
    await b.sync.syncNow()
    const a2 = await device('A')
    await a2.sync.syncNow()
    expect(a2.profile.loadProfile()).toBeNull()
  })

  it('propagates an edit and a delete, telling the screens that the data was replaced', async () => {
    const a = await device('A')
    a.routines.saveRoutines([routine('r1'), routine('r2')])
    await a.sync.connectSync()
    const b = await device('B')
    await b.sync.connectSync()

    const a2 = await device('A')
    a2.routines.saveRoutines([
      { ...routine('r1', 'Renamed'), updatedAt: '2026-02-01T00:00:00.000Z' },
    ])
    await a2.sync.syncNow()
    expect(a2.sync.getSyncState().pending).toBe(false)

    const b2 = await device('B')
    const replaced = vi.fn()
    b2.dataEvents.subscribeDataReplaced(replaced)
    await b2.sync.syncNow()

    expect(b2.routines.loadRoutines().map((item) => item.name)).toEqual(['Renamed'])
    expect(replaced).toHaveBeenCalledTimes(1)
  })

  it('settles once two devices with their own order have the same data', async () => {
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])
    await a.sync.connectSync()
    const b = await device('B')
    b.routines.saveRoutines([routine('r2')])
    await b.sync.connectSync()
    const writes = drive.writes

    await (await device('A')).sync.syncNow()
    await (await device('B')).sync.syncNow()

    expect(drive.writes).toBe(writes)
  })

  it('does not upload again when nothing changed', async () => {
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])
    await a.sync.connectSync()
    const writes = drive.writes

    await a.sync.syncNow()

    expect(drive.writes).toBe(writes)
  })

  it('runs one sync at a time and leaves changes made meanwhile pending', async () => {
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])
    await a.sync.connectSync()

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
      await app.sync.connectSync()
      contents.push([...drive.files.values()][0]?.content ?? '')
      resetDrive()
    }
    const oldest = addFile(contents[0] ?? '')
    addFile(contents[1] ?? '')

    const c = await device('C')
    await c.sync.connectSync()

    expect(ids(c).sort()).toEqual(['r1', 'r2'])
    expect([...drive.files.keys()]).toEqual([oldest])
    expect(cloudRoutines().sort()).toEqual(['r1', 'r2'])
  })

  it('repairs itself when an upload was applied but its answer was lost', async () => {
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])
    drive.loseNextWriteResponse = true
    await a.sync.connectSync()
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

describe('protecting the data', () => {
  it('never overwrites a cloud file it cannot read', async () => {
    const garbage = '{"app":"gimlagun","kind":"sync","version":9}'
    addFile(garbage)
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])

    await a.sync.connectSync()

    expect(a.sync.getSyncState()).toMatchObject({ status: 'error', error: 'unreadable' })
    expect(drive.writes).toBe(0)
    expect([...drive.files.values()][0]?.content).toBe(garbage)
    expect(ids(a)).toEqual(['r1'])
  })

  it('rolls back and uploads nothing when the data does not fit', async () => {
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])
    a.plans.savePlans([plan])
    await a.sync.connectSync()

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

    await b.sync.connectSync()

    expect(b.sync.getSyncState()).toMatchObject({ status: 'error', error: 'storage' })
    expect(ids(b)).toEqual(['r2'])
    expect(drive.writes).toBe(writes)
  })

  it('leaves the cloud copy alone when all data is deleted', async () => {
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])
    await a.sync.connectSync()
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
    await a.sync.connectSync()

    const b = await device('B')
    b.routines.saveRoutines([routine('r2')])
    const writes = drive.writes
    drive.onDownload = () => b.sync.disconnectSync()

    await b.sync.connectSync()

    expect(ids(b)).toEqual(['r2'])
    expect(b.state.loadSyncState()).toBeNull()
    expect(b.sync.getSyncState().status).toBe('off')
    expect(drive.writes).toBe(writes)
    expect(google.revoked).toEqual(['token-1'])
  })

  it('waits for a safe route before replacing data', async () => {
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])
    await a.sync.connectSync()

    const b = await device('B')
    await b.sync.connectSync()
    const a2 = await device('A')
    a2.routines.saveRoutines([routine('r1'), routine('r2')])
    await a2.sync.syncNow()

    const b2 = await device('B')
    stops.push(b2.sync.startSync())
    b2.sync.setSyncPath('/routines/r1/edit')
    await b2.sync.syncNow()
    expect(ids(b2)).toEqual(['r1'])

    b2.sync.setSyncPath('/routines')
    await vi.waitFor(() => expect(ids(b2).sort()).toEqual(['r1', 'r2']))
  })
})

describe('access', () => {
  it('stays off with the error when the first request is cancelled or the scope unticked', async () => {
    const a = await device('A')
    google.mode = 'cancel'
    await a.sync.connectSync()
    expect(a.sync.getSyncState()).toMatchObject({ status: 'off', error: 'cancelled' })

    google.mode = 'unticked'
    await a.sync.connectSync()
    expect(a.sync.getSyncState()).toMatchObject({ status: 'off', error: 'cancelled' })
    expect(a.state.loadSyncState()).toBeNull()
  })

  it('stays connected when a later request is cancelled', async () => {
    const a = await device('A')
    await a.sync.connectSync()
    const b = await device('A')
    google.mode = 'cancel'

    await b.sync.syncNow()

    expect(b.sync.getSyncState()).toMatchObject({ status: 'error', error: 'cancelled' })
    expect(b.state.loadSyncState()).not.toBeNull()
  })

  it('asks for access again after a 401', async () => {
    const a = await device('A')
    await a.sync.connectSync()
    drive.unauthorized = true

    await a.sync.syncNow()

    expect(a.sync.getSyncState().status).toBe('needs-access')
  })

  it('never opens the access popup from a background trigger', async () => {
    vi.useFakeTimers()
    const a = await device('A')
    await a.sync.connectSync()
    const b = await device('A')
    const requests = google.requests
    const calls = vi.mocked(fetch).mock.calls.length
    stops.push(b.sync.startSync())

    b.routines.saveRoutines([routine('r1')])
    await vi.advanceTimersByTimeAsync(10_000)
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('online'))

    expect(google.requests).toBe(requests)
    expect(vi.mocked(fetch).mock.calls.length).toBe(calls)
    expect(b.sync.getSyncState()).toMatchObject({ status: 'needs-access', pending: true })
  })

  it('uploads changes by itself a few seconds after they are made, with a live token', async () => {
    vi.useFakeTimers()
    const a = await device('A')
    stops.push(a.sync.startSync())
    await a.sync.connectSync()
    const writes = drive.writes

    a.routines.saveRoutines([routine('r1')])
    expect(a.sync.getSyncState().pending).toBe(false)
    await vi.advanceTimersByTimeAsync(1500)
    expect(a.sync.getSyncState().pending).toBe(true)
    await vi.advanceTimersByTimeAsync(5000)

    expect(drive.writes).toBe(writes + 1)
    expect(a.sync.getSyncState()).toMatchObject({ status: 'idle', pending: false })
    expect(cloudRoutines()).toEqual(['r1'])
  })

  it('does nothing at all while off, and loads the script only on request', async () => {
    Reflect.deleteProperty(window, 'google')
    const a = await device('A')
    a.routines.saveRoutines([routine('r1')])
    stops.push(a.sync.startSync(), a.sync.startSync())
    a.routines.saveRoutines([routine('r2')])
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('online'))

    expect(fetch).not.toHaveBeenCalled()
    expect(document.querySelector('script')).toBeNull()
    expect(a.sync.getSyncState()).toMatchObject({ available: true, status: 'off' })

    a.sync.prepareConnect()
    expect(document.querySelector('script')?.getAttribute('src')).toBe(
      'https://accounts.google.com/gsi/client',
    )
  })

  it('is unavailable without a client id', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '')
    const a = await device('A')

    await a.sync.connectSync()

    expect(a.sync.getSyncState()).toMatchObject({ available: false, status: 'off' })
    expect(google.requests).toBe(0)
  })
})

describe('deleting the cloud copy', () => {
  it('removes the files and disconnects', async () => {
    const a = await device('A')
    await a.sync.connectSync()

    expect(await a.sync.deleteCloudCopy()).toBe(true)

    expect(drive.files.size).toBe(0)
    expect(a.state.loadSyncState()).toBeNull()
    expect(a.sync.getSyncState().status).toBe('off')
  })

  it('stays connected when it fails', async () => {
    const a = await device('A')
    await a.sync.connectSync()
    vi.mocked(fetch).mockRejectedValue(new TypeError('offline'))

    expect(await a.sync.deleteCloudCopy()).toBe(false)

    expect(a.state.loadSyncState()).not.toBeNull()
    expect(a.sync.getSyncState()).toMatchObject({ status: 'error', error: 'network' })
  })
})

describe('isSyncSafePath', () => {
  it('allows the screens that hold no copy of the data', async () => {
    const { isSyncSafePath } = await import('./sync')

    for (const path of [
      '/',
      '/routines',
      '/routines/r1',
      '/plans',
      '/plans/p1',
      '/plans/library/x',
    ]) {
      expect(isSyncSafePath(path), path).toBe(true)
    }
    for (const path of [
      '/library',
      '/library/x',
      '/settings',
      '/profile',
      '/data',
      '/about',
      '/privacy',
      '/terms',
      '/feedback/',
    ]) {
      expect(isSyncSafePath(path), path).toBe(true)
    }
    for (const path of [
      '/routines/new',
      '/routines/r1/edit',
      '/plans/new',
      '/plans/new/manual',
      '/plans/generate',
      '/plans/import',
      '/plans/p1/edit',
      '/workout/r1',
      '/history',
      '/progress',
    ]) {
      expect(isSyncSafePath(path), path).toBe(false)
    }
  })
})
