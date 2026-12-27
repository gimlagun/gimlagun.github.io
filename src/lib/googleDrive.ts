const FILE_NAME = 'gimlagun-sync.json'
const FILES_URL = 'https://www.googleapis.com/drive/v3/files'
const UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files'
const WRITE_FIELDS = 'id,md5Checksum'

/** A token this close to expiring is not worth starting a sync with. */
const EXPIRY_MARGIN_MS = 30_000

export type DriveFile = { id: string; md5: string }

/** `needs-access`: the token is missing or was refused. `network`: anything else went wrong. */
export class DriveError extends Error {
  readonly kind: 'needs-access' | 'network'

  constructor(kind: 'needs-access' | 'network') {
    super(kind)
    this.kind = kind
  }
}

let accessToken: { value: string; expiresAt: number } | null = null
let sessionId: string | null = null

export function syncApiUrl(): string {
  return (import.meta.env.VITE_SYNC_API_URL ?? '').replace(/\/$/, '')
}

export function isConfigured(): boolean {
  return syncApiUrl() !== ''
}

export function getSessionId(): string | null {
  return sessionId
}

export function setSessionId(id: string | null): void {
  sessionId = id
  if (!id) {
    accessToken = null
  }
}

export function hasLiveToken(): boolean {
  return accessToken !== null && Date.now() < accessToken.expiresAt - EXPIRY_MARGIN_MS
}

export function forgetAccessToken(): void {
  accessToken = null
}

/** Redirects the browser to the worker login flow. */
export function beginLogin(returnTo: string): void {
  const base = syncApiUrl()
  if (!base) {
    throw new DriveError('network')
  }
  const url = new URL(`${base}/auth/login`)
  url.searchParams.set('return_to', returnTo)
  const target = url.toString()
  const test = (window as unknown as { __syncNavigate?: (url: string) => void }).__syncNavigate
  if (test) {
    test(target)
    return
  }
  window.location.assign(target)
}

async function refreshAccessToken(): Promise<void> {
  if (!sessionId) {
    throw new DriveError('needs-access')
  }

  const base = syncApiUrl()
  if (!base) {
    throw new DriveError('needs-access')
  }

  let response: Response
  try {
    response = await fetch(`${base}/auth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session: sessionId }),
    })
  } catch {
    throw new DriveError('network')
  }

  if (response.status === 401) {
    sessionId = null
    accessToken = null
    throw new DriveError('needs-access')
  }

  if (!response.ok) {
    throw new DriveError('network')
  }

  let body: { access_token?: unknown; expires_in?: unknown }
  try {
    body = (await response.json()) as { access_token?: unknown; expires_in?: unknown }
  } catch {
    throw new DriveError('network')
  }

  if (typeof body.access_token !== 'string') {
    throw new DriveError('network')
  }

  accessToken = {
    value: body.access_token,
    expiresAt: Date.now() + (Number(body.expires_in) || 3600) * 1000,
  }
}

async function ensureAccessToken(): Promise<string> {
  if (hasLiveToken() && accessToken) {
    return accessToken.value
  }
  await refreshAccessToken()
  if (!accessToken) {
    throw new DriveError('needs-access')
  }
  return accessToken.value
}

/** Tells the worker to revoke and delete the session. Best effort. */
export async function logoutSession(): Promise<void> {
  const current = sessionId
  sessionId = null
  accessToken = null
  const base = syncApiUrl()
  if (!current || !base) {
    return
  }

  try {
    await fetch(`${base}/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session: current }),
    })
  } catch {
    // The session expires by itself.
  }
}

async function driveFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const token = await ensureAccessToken()

  let response: Response
  try {
    response = await fetch(url, {
      ...init,
      headers: { ...init.headers, Authorization: `Bearer ${token}` },
    })
  } catch {
    throw new DriveError('network')
  }

  if (response.status === 401) {
    forgetAccessToken()
    // One retry with a refreshed token.
    const retriedToken = await ensureAccessToken()
    try {
      response = await fetch(url, {
        ...init,
        headers: { ...init.headers, Authorization: `Bearer ${retriedToken}` },
      })
    } catch {
      throw new DriveError('network')
    }
    if (response.status === 401) {
      forgetAccessToken()
      throw new DriveError('needs-access')
    }
  }

  if (!response.ok) {
    throw new DriveError('network')
  }

  return response
}

async function readFile(response: Response): Promise<DriveFile> {
  try {
    const body = (await response.json()) as { id?: unknown; md5Checksum?: unknown }
    if (typeof body.id === 'string') {
      return { id: body.id, md5: typeof body.md5Checksum === 'string' ? body.md5Checksum : '' }
    }
  } catch {
    // Handled below.
  }

  throw new DriveError('network')
}

/** The sync files in the app folder, oldest first. */
export async function listFiles(): Promise<DriveFile[]> {
  const query = encodeURIComponent(`name='${FILE_NAME}'`)
  const fields = encodeURIComponent('files(id,md5Checksum,createdTime)')
  const response = await driveFetch(
    `${FILES_URL}?spaces=appDataFolder&q=${query}&orderBy=createdTime&fields=${fields}`,
  )

  try {
    const body = (await response.json()) as { files?: { id: string; md5Checksum?: string }[] }
    return (body.files ?? []).map((file) => ({ id: file.id, md5: file.md5Checksum ?? '' }))
  } catch {
    throw new DriveError('network')
  }
}

export async function downloadFile(id: string): Promise<string> {
  const response = await driveFetch(`${FILES_URL}/${encodeURIComponent(id)}?alt=media`)

  try {
    return await response.text()
  } catch {
    throw new DriveError('network')
  }
}

export async function createFile(content: string): Promise<DriveFile> {
  const boundary = `gimlagun-${Math.random().toString(36).slice(2)}`
  const metadata = JSON.stringify({ name: FILE_NAME, parents: ['appDataFolder'] })
  const body =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n` +
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${content}\r\n--${boundary}--`

  return readFile(
    await driveFetch(
      `${UPLOAD_URL}?uploadType=multipart&fields=${encodeURIComponent(WRITE_FIELDS)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
        body,
      },
    ),
  )
}

export async function updateFile(id: string, content: string): Promise<DriveFile> {
  return readFile(
    await driveFetch(
      `${UPLOAD_URL}/${encodeURIComponent(id)}?uploadType=media&fields=${encodeURIComponent(WRITE_FIELDS)}`,
      { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: content },
    ),
  )
}

export async function deleteFile(id: string): Promise<void> {
  await driveFetch(`${FILES_URL}/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export type AuthCallback = { session: string | null; error: string | null }

/** Reads the auth callback params left by the worker and cleans the URL. */
export function consumeAuthCallback(): AuthCallback | null {
  if (typeof window === 'undefined') {
    return null
  }
  const hash = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash
  if (!hash) {
    return null
  }
  const params = new URLSearchParams(hash)
  const session = params.get('session')
  const error = params.get('error')
  if (!session && !error) {
    return null
  }

  // Only clear auth params, preserve other hash uses (e.g. shared routine links).
  params.delete('session')
  params.delete('error')
  const rest = params.toString()
  const next = `${window.location.pathname}${window.location.search}${rest ? `#${rest}` : ''}`
  window.history.replaceState(window.history.state, '', next)

  return { session, error }
}
