import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { VoicePack } from './voicePack'

const RATE = 1000
let started: { clip: number; at: number; length: number }[]
let stopped: number
let pack: VoicePack | null

vi.mock('./voicePack', () => ({ currentVoicePack: async () => pack }))

/** Each clip is one second of sound inside silence. Its file holds only its number. */
class FakeAudio {
  state = 'running'
  currentTime = 10
  destination = {}
  createGain = () => ({
    gain: { setValueAtTime: () => {}, linearRampToValueAtTime: () => {} },
    connect: () => {},
  })
  decodeAudioData = async (file: ArrayBuffer) => {
    const samples = new Float32Array(2 * RATE)
    samples.fill(0.5, 200, 1200)
    return { clip: new Uint8Array(file)[0], sampleRate: RATE, getChannelData: () => samples }
  }
  createBufferSource = () => {
    const source = {
      buffer: null as { clip: number } | null,
      connect: () => {},
      start: (at: number, _from: number, length: number) =>
        started.push({ clip: source.buffer?.clip ?? -1, at, length }),
      stop: () => {
        stopped += 1
      },
    }
    return source
  }
}

vi.stubGlobal('AudioContext', FakeAudio)
const { playClips, soundingPart, stopClips } = await import('./clipPlayer')

beforeEach(() => {
  started = []
  stopped = 0
  const ids = ['from-20', 'to-30', 'num-21', 'say-rest']
  pack = {
    index: {},
    clip: (id) => (ids.includes(id) ? Uint8Array.of(ids.indexOf(id)).buffer : null),
  }
})

afterEach(() => {
  stopClips()
  vi.useRealTimers()
})

it('finds the sound inside the silence', () => {
  const samples = new Float32Array(1000)
  samples.fill(0.5, 300, 600)
  const { from, to } = soundingPart(samples, RATE)
  expect(from).toBeCloseTo(0.29)
  expect(to).toBeCloseTo(0.61)
  expect(soundingPart(new Float32Array(10), RATE)).toEqual({ from: 0, to: 0 })
})

it('plays clips in a row with their pauses, after the beep, without the missing ones', async () => {
  vi.useFakeTimers()
  await playClips(['from-20', 'to-30', 'reps-250', 'num-21', 'say-rest'], 500)
  expect(started.map(({ clip }) => clip)).toEqual([0, 1, 2, 3])
  const [a, b, c, d] = started.map(({ at }) => at)
  expect(a).toBeCloseTo(10.5)
  expect(b).toBeCloseTo(10.5 + 1.02)
  expect(c).toBeCloseTo(10.5 + 2.04 + 0.25)
  expect(d).toBeCloseTo(10.5 + 3.06 + 0.35)
})

it('says only the last thing asked, and stops what sounds', async () => {
  await Promise.all([playClips(['say-rest']), playClips(['num-21'])])
  expect(started.map(({ clip }) => clip)).toEqual([2])
  stopClips()
  expect(stopped).toBe(1)
})

it('drops what comes too late, unless it waits for the download', async () => {
  await playClips(['say-rest'], -5000)
  expect(started).toEqual([])
  await playClips(['say-rest'], -5000, { patient: true })
  expect(started).toHaveLength(1)
})

it('is silent without the pack', async () => {
  pack = null
  await playClips(['say-rest'], 0, { patient: true })
  expect(started).toEqual([])
})
