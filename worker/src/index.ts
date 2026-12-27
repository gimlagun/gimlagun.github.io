/**
 * Minimal OAuth backend for Gimlagun's Google Drive sync.
 *
 * It holds the Google client secret and refresh tokens. The browser only
 * receives short-lived access tokens and an opaque session id (kept in memory
 * by the app). Drive data never passes through this worker.
 */

interface Env {
  SYNC_KV: KVNamespace
  GOOGLE_CLIENT_ID: string
  GOOGLE_CLIENT_SECRET: string
  ALLOWED_ORIGINS: string
  DEFAULT_RETURN_TO: string
}

type PendingAuth = {
  verifier: string
  returnTo: string
  createdAt: number
}

type Session = {
  refreshToken: string
  createdAt: number
}

type GoogleTokenResponse = {
  access_token?: string
  refresh_token?: string
  expires_in?: number
  token_type?: string
  scope?: string
  error?: string
  error_description?: string
}

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'
const GOOGLE_REVOKE_URL = 'https://oauth2.googleapis.com/revoke'
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata'

const PENDING_TTL_SECONDS = 10 * 60
const SESSION_TTL_SECONDS = 180 * 24 * 60 * 60

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    if (request.method === 'OPTIONS') {
      return corsPreflight(request, env)
    }

    let response: Response
    try {
      switch (`${request.method} ${url.pathname}`) {
        case 'GET /':
          response = json({ ok: true, service: 'gimlagun-sync' })
          break
        case 'GET /auth/login':
          response = await handleLogin(request, env, url)
          break
        case 'GET /auth/callback':
          response = await handleCallback(request, env, url)
          break
        case 'POST /auth/token':
          response = await handleToken(request, env)
          break
        case 'POST /auth/logout':
          response = await handleLogout(request, env)
          break
        default:
          response = json({ error: 'not_found' }, 404)
      }
    } catch {
      response = json({ error: 'server_error' }, 500)
    }

    return withCors(request, env, response)
  },
}

async function handleLogin(request: Request, env: Env, url: URL): Promise<Response> {
  const returnTo = resolveReturnTo(url.searchParams.get('return_to'), env)
  if (!returnTo) {
    return json({ error: 'invalid_return_to' }, 400)
  }

  const state = randomId(24)
  const verifier = randomId(48)
  const challenge = await pkceChallenge(verifier)
  const pending: PendingAuth = { verifier, returnTo, createdAt: Date.now() }

  await env.SYNC_KV.put(pendingKey(state), JSON.stringify(pending), {
    expirationTtl: PENDING_TTL_SECONDS,
  })

  const redirectUri = callbackUrl(url)
  const auth = new URL(GOOGLE_AUTH_URL)
  auth.searchParams.set('client_id', requireEnv(env.GOOGLE_CLIENT_ID, 'GOOGLE_CLIENT_ID'))
  auth.searchParams.set('redirect_uri', redirectUri)
  auth.searchParams.set('response_type', 'code')
  auth.searchParams.set('scope', SCOPE)
  auth.searchParams.set('access_type', 'offline')
  auth.searchParams.set('prompt', 'consent')
  auth.searchParams.set('include_granted_scopes', 'true')
  auth.searchParams.set('state', state)
  auth.searchParams.set('code_challenge', challenge)
  auth.searchParams.set('code_challenge_method', 'S256')

  // A real navigation (not fetch) starts login; reject cross-site fetches.
  if (request.headers.get('Sec-Fetch-Mode') === 'cors') {
    return json({ error: 'use_navigation' }, 400)
  }

  return Response.redirect(auth.toString(), 302)
}

async function handleCallback(request: Request, env: Env, url: URL): Promise<Response> {
  const error = url.searchParams.get('error')
  const state = url.searchParams.get('state')
  const code = url.searchParams.get('code')

  if (!state) {
    return json({ error: 'missing_state' }, 400)
  }

  const pending = await readPending(env, state)
  if (!pending) {
    return json({ error: 'invalid_state' }, 400)
  }

  await env.SYNC_KV.delete(pendingKey(state))

  if (error || !code) {
    return redirectToApp(pending.returnTo, { error: error || 'missing_code' })
  }

  const tokens = await exchangeCode(env, code, callbackUrl(url), pending.verifier)
  if (!tokens.refresh_token) {
    return redirectToApp(pending.returnTo, { error: 'missing_refresh_token' })
  }

  const sessionId = randomId(32)
  const session: Session = { refreshToken: tokens.refresh_token, createdAt: Date.now() }
  await env.SYNC_KV.put(sessionKey(sessionId), JSON.stringify(session), {
    expirationTtl: SESSION_TTL_SECONDS,
  })

  return redirectToApp(pending.returnTo, { session: sessionId })
}

async function handleToken(request: Request, env: Env): Promise<Response> {
  const body = await readJsonBody(request)
  const sessionId = typeof body?.session === 'string' ? body.session : ''
  if (!sessionId) {
    return json({ error: 'invalid_session' }, 400)
  }

  const session = await readSession(env, sessionId)
  if (!session) {
    return json({ error: 'invalid_session' }, 401)
  }

  const refreshed = await refreshAccessToken(env, session.refreshToken)
  if (refreshed.error) {
    const status = refreshed.error === 'invalid_grant' ? 401 : 502
    if (status === 401) {
      await env.SYNC_KV.delete(sessionKey(sessionId))
    }
    return json({ error: refreshed.error }, status)
  }

  if (!refreshed.access_token) {
    return json({ error: 'missing_access_token' }, 502)
  }

  // Google may rotate the refresh token.
  if (refreshed.refresh_token && refreshed.refresh_token !== session.refreshToken) {
    const updated: Session = { ...session, refreshToken: refreshed.refresh_token }
    await env.SYNC_KV.put(sessionKey(sessionId), JSON.stringify(updated), {
      expirationTtl: SESSION_TTL_SECONDS,
    })
  }

  return json({
    access_token: refreshed.access_token,
    expires_in: typeof refreshed.expires_in === 'number' ? refreshed.expires_in : 3600,
    scope: refreshed.scope ?? SCOPE,
    token_type: refreshed.token_type ?? 'Bearer',
  })
}

async function handleLogout(request: Request, env: Env): Promise<Response> {
  const body = await readJsonBody(request)
  const sessionId = typeof body?.session === 'string' ? body.session : ''
  if (!sessionId) {
    return json({ ok: true })
  }

  const session = await readSession(env, sessionId)
  await env.SYNC_KV.delete(sessionKey(sessionId))

  if (session?.refreshToken) {
    await revokeGoogleToken(session.refreshToken)
  }

  return json({ ok: true })
}

async function exchangeCode(
  env: Env,
  code: string,
  redirectUri: string,
  verifier: string,
): Promise<GoogleTokenResponse> {
  const body = new URLSearchParams({
    client_id: requireEnv(env.GOOGLE_CLIENT_ID, 'GOOGLE_CLIENT_ID'),
    client_secret: requireEnv(env.GOOGLE_CLIENT_SECRET, 'GOOGLE_CLIENT_SECRET'),
    code,
    code_verifier: verifier,
    grant_type: 'authorization_code',
    redirect_uri: redirectUri,
  })

  return googleTokenRequest(body)
}

async function refreshAccessToken(env: Env, refreshToken: string): Promise<GoogleTokenResponse> {
  const body = new URLSearchParams({
    client_id: requireEnv(env.GOOGLE_CLIENT_ID, 'GOOGLE_CLIENT_ID'),
    client_secret: requireEnv(env.GOOGLE_CLIENT_SECRET, 'GOOGLE_CLIENT_SECRET'),
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  })

  return googleTokenRequest(body)
}

async function googleTokenRequest(body: URLSearchParams): Promise<GoogleTokenResponse> {
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })

  try {
    return (await response.json()) as GoogleTokenResponse
  } catch {
    return { error: 'invalid_response' }
  }
}

async function revokeGoogleToken(token: string): Promise<void> {
  try {
    await fetch(GOOGLE_REVOKE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ token }),
    })
  } catch {
    // Revocation is best-effort; the session is already deleted.
  }
}

async function readPending(env: Env, state: string): Promise<PendingAuth | null> {
  return readKvJson<PendingAuth>(env, pendingKey(state))
}

async function readSession(env: Env, sessionId: string): Promise<Session | null> {
  return readKvJson<Session>(env, sessionKey(sessionId))
}

async function readKvJson<T>(env: Env, key: string): Promise<T | null> {
  const raw = await env.SYNC_KV.get(key)
  if (!raw) {
    return null
  }
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

function pendingKey(state: string): string {
  return `pending:${state}`
}

function sessionKey(sessionId: string): string {
  return `session:${sessionId}`
}

function callbackUrl(url: URL): string {
  return new URL('/auth/callback', url.origin).toString()
}

function resolveReturnTo(value: string | null, env: Env): string | null {
  const fallback = env.DEFAULT_RETURN_TO || 'https://gimlagun.github.io/data'
  const allowed = allowedOrigins(env)

  let candidate: URL
  try {
    candidate = new URL(value || fallback)
  } catch {
    return null
  }

  if (!allowed.has(candidate.origin)) {
    return null
  }

  candidate.hash = ''
  return candidate.toString()
}

function redirectToApp(returnTo: string, params: Record<string, string>): Response {
  const target = new URL(returnTo)
  const hash = new URLSearchParams(params)
  target.hash = hash.toString()
  return Response.redirect(target.toString(), 302)
}

function allowedOrigins(env: Env): Set<string> {
  const origins = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
  return new Set(origins)
}

function corsOrigin(request: Request, env: Env): string | null {
  const origin = request.headers.get('Origin')
  if (!origin) {
    return null
  }
  return allowedOrigins(env).has(origin) ? origin : null
}

function withCors(request: Request, env: Env, response: Response): Response {
  const origin = corsOrigin(request, env)
  if (!origin) {
    return response
  }

  const headers = new Headers(response.headers)
  headers.set('Access-Control-Allow-Origin', origin)
  headers.set('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
  headers.set('Access-Control-Allow-Headers', 'Content-Type')
  headers.set('Access-Control-Max-Age', '86400')
  headers.set('Vary', 'Origin')
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

function corsPreflight(request: Request, env: Env): Response {
  const origin = corsOrigin(request, env)
  if (!origin) {
    return new Response(null, { status: 403 })
  }
  return withCors(request, env, new Response(null, { status: 204 }))
}

async function readJsonBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const value = (await request.json()) as unknown
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return null
    }
    return value as Record<string, unknown>
  } catch {
    return null
  }
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  })
}

function randomId(bytes: number): string {
  const buffer = new Uint8Array(bytes)
  crypto.getRandomValues(buffer)
  return base64Url(buffer)
}

async function pkceChallenge(verifier: string): Promise<string> {
  const data = new TextEncoder().encode(verifier)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return base64Url(new Uint8Array(digest))
}

function base64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function requireEnv(value: string | undefined, name: string): string {
  if (!value) {
    throw new Error(`Missing ${name}`)
  }
  return value
}
