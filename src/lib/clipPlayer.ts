import { audioContext, primeSounds } from './sounds'
import { currentVoicePack } from './voicePack'

/** Something said later than this would mislead: the workout has moved on. */
const MAX_LATE_MS = 1000

/** Short enough not to be heard, long enough not to click. */
const FADE_SECONDS = 0.02

/** Sound below this part of the loudest moment is the silence an MP3 adds around a clip. */
const SILENCE = 0.01
const MARGIN_SECONDS = 0.01

/** Seconds of silence after a clip: none inside a range, a short breath inside a list. */
export function pauseAfter(id: string): number {
  if (id.startsWith('from-')) {
    return 0
  }
  return /^(num|set|round)-\d+$/.test(id) ? 0.1 : 0.25
}

/** Where the sound of a clip begins and ends, in seconds. Browsers pad an MP3 differently. */
export function soundingPart(samples: Float32Array, rate: number): { from: number; to: number } {
  const peak = samples.reduce((top, sample) => Math.max(top, Math.abs(sample)), 0)
  const sounds = (sample: number) => Math.abs(sample) > peak * SILENCE
  const first = samples.findIndex(sounds)
  if (first < 0) {
    return { from: 0, to: 0 }
  }

  let last = samples.length - 1
  while (!sounds(samples[last] ?? 0)) {
    last -= 1
  }
  return {
    from: Math.max(0, first / rate - MARGIN_SECONDS),
    to: Math.min(samples.length / rate, (last + 1) / rate + MARGIN_SECONDS),
  }
}

/** Recorded clips need nothing of the device but the audio that plays the beeps. */
export const canPlayClips = (): boolean =>
  typeof window !== 'undefined' && ('AudioContext' in window || 'webkitAudioContext' in window)

let turn = 0
let playing: { gain: GainNode; sources: AudioBufferSourceNode[] } | null = null

export function stopClips(): void {
  turn += 1
  const audio = playing && audioContext()
  if (playing && audio) {
    const { gain, sources } = playing
    gain.gain.setValueAtTime(1, audio.currentTime)
    gain.gain.linearRampToValueAtTime(0, audio.currentTime + FADE_SECONDS)
    sources.forEach((source) => source.stop(audio.currentTime + FADE_SECONDS))
  }
  playing = null
}

/**
 * Plays clips in a row after `delayMs`, in place of anything still being said. Clips that do not
 * exist are left out. `patient` waits for the download, for a confirmation that is never old news.
 */
export async function playClips(
  ids: string[],
  delayMs = 0,
  { patient = false } = {},
): Promise<void> {
  stopClips()
  const mine = turn
  const dueAt = Date.now() + delayMs
  // Before anything is awaited: a browser only unlocks audio inside a tap.
  primeSounds()

  const audio = audioContext()
  const pack = await currentVoicePack()
  if (!audio || !pack || mine !== turn) {
    return
  }

  const files = ids.flatMap((id) => {
    const file = pack.clip(id)
    return file ? [{ id, file }] : []
  })
  const clips = await Promise.all(
    files.map(async ({ id, file }) => ({ id, buffer: await audio.decodeAudioData(file) })),
  ).catch(() => [])
  if (audio.state !== 'running') {
    await audio.resume().catch(() => {})
  }

  const late = Date.now() - dueAt
  if (clips.length === 0 || mine !== turn || (!patient && late > MAX_LATE_MS)) {
    return
  }

  const gain = audio.createGain()
  gain.connect(audio.destination)
  let at = audio.currentTime + Math.max(0, -late) / 1000
  const sources = clips.map(({ id, buffer }) => {
    const { from, to } = soundingPart(buffer.getChannelData(0), buffer.sampleRate)
    const source = audio.createBufferSource()
    source.buffer = buffer
    source.connect(gain)
    source.start(at, from, to - from)
    at += to - from + pauseAfter(id)
    return source
  })
  playing = { gain, sources }
}
