import { readJson, writeJson } from './storage'

const SOUND_KEY = 'sound'

let context: AudioContext | null = null

export function readSoundEnabled(): boolean {
  return readJson<boolean>(SOUND_KEY, true)
}

export function setSoundEnabled(enabled: boolean): void {
  writeJson(SOUND_KEY, enabled)
}

/** The one audio output of the app, for the beeps and the recorded voice. */
export function audioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null
  }

  if (context) {
    return context
  }

  const AudioContextClass =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext

  if (!AudioContextClass) {
    return null
  }

  context = new AudioContextClass()
  return context
}

/** Unlock audio on a user gesture so later timer cues are allowed to play. */
export function primeSounds(): void {
  const audio = audioContext()
  // Besides "suspended", iOS leaves the context "interrupted" after a call or Siri.
  if (audio && audio.state !== 'running') {
    audio.resume().catch(() => {})
  }
}

export type Cue = 'start' | 'done' | 'switch' | 'turn' | 'soon' | 'finish' | 'tick'

type Tone = { frequency: number; offset: number; duration: number }

/**
 * Short motifs, meant to be told apart from across the room without looking:
 * - start rises and repeats: work begins now.
 * - done falls once: stop, the clock leads on.
 * - switch alternates between two notes: same exercise, other side.
 * - turn is two long rising notes: nothing runs until the user presses Start.
 * - soon is two short knocks: ten seconds to be back in place.
 * - finish climbs a triad: the workout is over.
 * - tick counts down the last three seconds before a change.
 */
const tones: Record<Cue, Tone[]> = {
  start: [
    { frequency: 988, offset: 0, duration: 0.12 },
    { frequency: 1319, offset: 0.16, duration: 0.12 },
    { frequency: 1760, offset: 0.32, duration: 0.24 },
    { frequency: 988, offset: 0.9, duration: 0.12 },
    { frequency: 1319, offset: 1.06, duration: 0.12 },
    { frequency: 1760, offset: 1.22, duration: 0.32 },
  ],
  done: [
    { frequency: 1319, offset: 0, duration: 0.15 },
    { frequency: 988, offset: 0.2, duration: 0.32 },
  ],
  switch: [
    { frequency: 1760, offset: 0, duration: 0.12 },
    { frequency: 1175, offset: 0.15, duration: 0.12 },
    { frequency: 1760, offset: 0.3, duration: 0.12 },
    { frequency: 1175, offset: 0.45, duration: 0.12 },
  ],
  turn: [
    { frequency: 880, offset: 0, duration: 0.4 },
    { frequency: 1319, offset: 0.45, duration: 0.6 },
  ],
  soon: [
    { frequency: 1319, offset: 0, duration: 0.07 },
    { frequency: 1319, offset: 0.14, duration: 0.07 },
  ],
  finish: [
    { frequency: 1047, offset: 0, duration: 0.16 },
    { frequency: 1319, offset: 0.18, duration: 0.16 },
    { frequency: 1568, offset: 0.36, duration: 0.5 },
  ],
  tick: [{ frequency: 1175, offset: 0, duration: 0.09 }],
}

/** How long a cue sounds. */
export function cueMs(cue: Cue): number {
  return Math.max(...tones[cue].map((tone) => tone.offset + tone.duration)) * 1000
}

const vibrations: Record<Cue, number[]> = {
  start: [120, 80, 120, 80, 220, 350, 120, 80, 120, 80, 260],
  done: [220],
  switch: [80, 60, 80, 60, 80, 60, 80],
  turn: [400, 100, 600],
  soon: [70, 70, 70],
  finish: [90, 60, 90, 60, 90, 60, 320],
  tick: [40],
}

/** A gym is loud and a phone speaker small: close to full volume, no two tones overlap. */
const PEAK_GAIN = 0.8

/** A cue that could not play within this time is dropped: a late one would mislead. */
const MAX_DELAY_MS = 500

function vibrate(pattern: number[]): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return
  }

  navigator.vibrate(pattern)
}

function schedule(audio: AudioContext, cue: Cue): void {
  for (const tone of tones[cue]) {
    const oscillator = audio.createOscillator()
    const gain = audio.createGain()
    const start = audio.currentTime + tone.offset

    // A triangle has overtones, which carry further on a small speaker than a pure sine.
    oscillator.type = 'triangle'
    oscillator.frequency.value = tone.frequency
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(PEAK_GAIN, start + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.duration)

    oscillator.connect(gain)
    gain.connect(audio.destination)
    oscillator.start(start)
    oscillator.stop(start + tone.duration + 0.02)
  }
}

export function playCue(cue: Cue): void {
  if (!readSoundEnabled()) {
    return
  }

  vibrate(vibrations[cue])

  const audio = audioContext()
  if (!audio) {
    return
  }

  if (audio.state === 'running') {
    schedule(audio, cue)
    return
  }

  // Scheduled on a stopped context, cues would pile up and all sound when it resumes.
  const askedAt = Date.now()
  audio
    .resume()
    .then(() => {
      if (Date.now() - askedAt <= MAX_DELAY_MS) {
        schedule(audio, cue)
      }
    })
    .catch(() => {})
}
