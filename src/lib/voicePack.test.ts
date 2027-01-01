import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { exerciseCatalogById } from '@/data/exercises'
import { createExercise } from './blockHelpers'
import { catalogExerciseRef } from './routines'
import {
  MAX_NUMBER,
  MAX_TOTAL,
  exerciseClip,
  phraseClips,
  rangeClips,
  repClips,
  roundClips,
  schemeClips,
} from './voiceClips'
import { VOICE_PACK_MB, parseVoicePack } from './voicePack'

const bytes = Uint8Array.from(atob(readFileSync('public/voice/eu-3.pack', 'base64')), (char) =>
  char.charCodeAt(0),
)
const pack = parseVoicePack(bytes.buffer)
const missing = (ids: string[]) => [...new Set(ids)].filter((id) => !pack.clip(id)?.byteLength)
const numbers = Array.from({ length: MAX_NUMBER }, (_, index) => index + 1)

describe('the Basque clips', () => {
  // A failure here means a clip has to be made, or made again, before the change can go out.
  it('name every exercise as the catalog does now', () => {
    const exercises = [...exerciseCatalogById.values()]
    const clipOf = (id: string) => exerciseClip(createExercise({ ref: catalogExerciseRef(id) }))
    expect(missing(exercises.map(({ id }) => clipOf(id)))).toEqual([])
    expect(
      exercises
        .filter(({ id, name }) => pack.index[clipOf(id)]?.[2] !== name.eu)
        .map(({ id, name }) => `${id}: ${name.eu}`),
    ).toEqual([])
  })

  it('say every phrase, amount, set and round', () => {
    const amounts = numbers.flatMap((min) => [
      ...repClips(min),
      ...schemeClips([min, min]),
      ...rangeClips({ min, max: null }),
      ...numbers.slice(min - 1).flatMap((max) => rangeClips({ min, max })),
    ])
    const rounds = (['set', 'round'] as const).flatMap((kind) =>
      numbers
        .slice(1, MAX_TOTAL[kind])
        .flatMap((total) =>
          numbers.slice(0, total).flatMap((number) => roundClips(kind, { number, total })),
        ),
    )
    expect(missing([...phraseClips, ...amounts, ...rounds])).toEqual([])
  })

  it('weigh what Settings says', () => {
    expect(bytes.length / 1e6).toBeCloseTo(VOICE_PACK_MB, 0)
  })
})

it('leaves out what has no clip', () => {
  expect(repClips(250)).toEqual([])
  expect(repClips(0)).toEqual([])
  expect(rangeClips({ min: 90, max: 120 })).toEqual([])
  expect(schemeClips([200, 100])).toEqual([])
  expect(roundClips('set', { number: 3, total: 40 })).toEqual([])
  expect(pack.clip('constructor')).toBeNull()
})

describe('getting the pack', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  async function fresh(kept: Map<string, Response>) {
    vi.resetModules()
    vi.stubGlobal('caches', {
      open: async () => ({
        match: async (key: string) => kept.get(key)?.clone(),
        keys: async () => [...kept.keys()],
        delete: async (key: string) => kept.delete(key),
        put: async (key: string, response: Response) => void kept.set(key, response),
      }),
    })
    return import('./voicePack')
  }

  it('downloads it once, drops the old one, and is there offline the next time', async () => {
    const kept = new Map([['/voice/eu-0.pack', new Response('old')]])
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(bytes)),
    )
    const first = await fresh(kept)
    expect((await first.loadVoicePack())?.clip('say-rest')).not.toBeNull()
    await first.loadVoicePack()
    expect(fetch).toHaveBeenCalledTimes(1)
    expect([...kept.keys()]).toEqual(['/voice/eu-3.pack'])

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
    const second = await fresh(kept)
    expect((await second.loadVoicePack())?.clip('say-rest')).not.toBeNull()
    expect(second.voicePackStatus()).toBe('ready')
  })

  it('says when it fails, and tries again when asked', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
    const voice = await fresh(new Map())
    expect(await voice.loadVoicePack()).toBeNull()
    expect(voice.voicePackStatus()).toBe('failed')
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(bytes)),
    )
    expect(await voice.loadVoicePack()).not.toBeNull()
  })
})
