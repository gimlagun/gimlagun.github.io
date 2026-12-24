const SCRIPT_URL = 'https://accounts.google.com/gsi/client'
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata'
const FILE_NAME = 'gimlagun-sync.json'
const FILES_URL = 'https://www.googleapis.com/drive/v3/files'
const UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files'
const WRITE_FIELDS = 'id,md5Checksum'

/** A token this close to expiring is not worth starting a sync with. */
const EXPIRY_MARGIN_MS = 30_000

type TokenResponse = {
  access_token?: string
  expires_in?: number | string
  scope?: string
  error?: string
}

type TokenClient = { requestAccessToken: (config?: { prompt?: string }) => void }

type GoogleOauth2 = {
  initTokenClient: (config: {
    client_id: string
    scope: string
    callback: (response: TokenResponse) => void
    error_callback?: (error: unknown) => void
  }) => TokenClient
  revoke: (token: string, done?: () => void) => void
}

type GoogleWindow = Window & { google?: { accounts?: { oauth2?: GoogleOauth2 } } }

export type DriveFile = { id: string; md5: string }

/** `needs-access`: the token is missing or was refused. `network`: anything else went wrong. */
export class DriveError extends Error {
  readonly kind: 'needs-access' | 'network'

  constructor(kind: 'needs-access' | 'network') {
    super(kind)
    this.kind = kind
  }
}

let token: { value: string; expiresAt: number } | null = null
let scriptPromise: Promise<void> | null = null
let client: { id: string; instance: TokenClient } | null = null
let pendingAccess: Promise<'granted' | 'cancelled'> | null = null
let settleAccess: ((result: 'granted' | 'cancelled') => void) | null = null

function oauth2(): GoogleOauth2 | null {
  return (window as GoogleWindow).google?.accounts?.oauth2 ?? null
}

/** Loads Google's script on demand. */
export function loadGoogleScript(): Promise<void> {
  if (oauth2()) {
    return Promise.resolve()
  }

  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      script.remove()
      scriptPromise = null
      reject(new DriveError('network'))
    }
    document.head.appendChild(script)
  })

  return scriptPromise
}

export function hasLiveToken(): boolean {
  return token !== null && Date.now() < token.expiresAt - EXPIRY_MARGIN_MS
}

export function forgetToken(): void {
  token = null
}

/** Forgets the token and tells Google it is no longer needed. */
export function revokeToken(): void {
  const current = token
  token = null
  if (current) {
    try {
      oauth2()?.revoke(current.value, () => {})
    } catch {
      // The token expires by itself.
    }
  }
}

function onTokenResponse(response: TokenResponse): void {
  const granted =
    !response.error &&
    typeof response.access_token === 'string' &&
    (response.scope ?? '').split(' ').includes(SCOPE)

  if (granted) {
    token = {
      value: response.access_token as string,
      expiresAt: Date.now() + (Number(response.expires_in) || 3600) * 1000,
    }
  }

  settleAccess?.(granted ? 'granted' : 'cancelled')
}

function tokenClient(clientId: string, api: GoogleOauth2): TokenClient {
  if (client?.id !== clientId) {
    client = {
      id: clientId,
      instance: api.initTokenClient({
        client_id: clientId,
        scope: SCOPE,
        callback: onTokenResponse,
        error_callback: () => settleAccess?.('cancelled'),
      }),
    }
  }

  return client.instance
}

/**
 * Asks the user for access. When the script is loaded the request starts synchronously, so call
 * this straight from a tap: browsers block a popup opened after an await. Resolves `cancelled`
 * when the popup is closed or the scope was not granted; rejects when the script cannot load.
 */
export function requestAccess(clientId: string): Promise<'granted' | 'cancelled'> {
  if (pendingAccess) {
    return pendingAccess
  }

  const start = (api: GoogleOauth2) =>
    new Promise<'granted' | 'cancelled'>((resolve) => {
      settleAccess = resolve
      tokenClient(clientId, api).requestAccessToken()
    })

  const api = oauth2()
  const request = api ? start(api) : loadGoogleScript().then(() => start(oauth2() as GoogleOauth2))

  pendingAccess = request.finally(() => {
    pendingAccess = null
    settleAccess = null
  })

  return pendingAccess
}

async function driveFetch(url: string, init: RequestInit = {}): Promise<Response> {
  if (!hasLiveToken() || !token) {
    throw new DriveError('needs-access')
  }

  let response: Response
  try {
    response = await fetch(url, {
      ...init,
      headers: { ...init.headers, Authorization: `Bearer ${token.value}` },
    })
  } catch {
    throw new DriveError('network')
  }

  if (response.status === 401) {
    forgetToken()
    throw new DriveError('needs-access')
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
