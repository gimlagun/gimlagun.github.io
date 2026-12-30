import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import appSource from '@/App.tsx?raw'
import { publicRoutes } from '@/pages/publicRoutes'
import type * as Usage from './usage'

const ENDPOINT = 'https://example.test/count'
const fetchMock = vi.fn<typeof fetch>()
let usage: typeof Usage

function sent(index = 0): URL {
  return new URL(String(fetchMock.mock.calls[index]?.[0]))
}

function setReferrer(value: string) {
  Object.defineProperty(document, 'referrer', { configurable: true, value })
}

describe('usage counts', () => {
  beforeEach(async () => {
    vi.resetModules()
    fetchMock.mockReset().mockResolvedValue(new Response())
    vi.stubGlobal('fetch', fetchMock)
    vi.stubEnv('VITE_GOATCOUNTER_URL', ENDPOINT)
    setReferrer('')
    usage = await import('./usage')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    setReferrer('')
  })

  it('sends nothing without an address', () => {
    vi.stubEnv('VITE_GOATCOUNTER_URL', '')
    usage.countScreen('/')
    usage.countEvent('workout-started')

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sends the route and never the id, the tab title or the query', () => {
    document.title = 'My secret routine - Gimlagun'
    usage.countScreen('/workout/abc-123')

    expect(sent().searchParams.get('p')).toBe('/workout/:routineId')
    expect([...sent().searchParams.keys()].sort()).toEqual(['p', 'rnd', 's'])
    expect(sent().href).not.toMatch(/abc-123|secret/)
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    })
  })

  it('hides an unknown address', () => {
    expect(usage.usageScreen('/someone@example.com')).toBe('/not-found')
    expect(usage.usageScreen('/routines/new')).toBe('/routines/new')
    expect(usage.usageScreen('/routines/42')).toBe('/routines/:routineId')
  })

  it('sends the referring site once, without its page', () => {
    setReferrer('https://search.example/find?q=private')
    usage.countScreen('/')
    usage.countScreen('/routines')

    expect(sent(0).searchParams.get('r')).toBe('https://search.example')
    expect(sent(1).searchParams.has('r')).toBe(false)
  })

  it('sends events by name', () => {
    usage.countEvent('workout-finished')

    expect(sent().searchParams.get('p')).toBe('workout-finished')
    expect(sent().searchParams.get('e')).toBe('true')
  })

  it('ignores a failed request', async () => {
    fetchMock.mockRejectedValue(new TypeError('offline'))
    expect(() => usage.countScreen('/')).not.toThrow()
    await Promise.resolve()
  })

  it('knows every route of the app', () => {
    const routes = [
      ...publicRoutes.map(({ path }) => path),
      ...[...appSource.matchAll(/<Route path="([^"*]+)"/g)].map((match) => match[1]),
    ]

    expect(routes.length).toBeGreaterThan(20)
    expect([...usage.usageScreens].sort()).toEqual([...routes].sort())
  })
})
