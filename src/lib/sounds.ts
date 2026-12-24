import { readJson, writeJson } from './storage'

const SOUND_KEY = 'sound'

let context: AudioContext | null = null

export function readSoundEnabled(): boolean {
  return readJson<boolean>(SOUND_KEY, true)
}

export function setSoundEnabled(enabled: boolean): void {
  writeJson(SOUND_KEY, enabled)
}

function getContext(): AudioContext | null {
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
  const audio = getContext()
  if (audio && audio.state === 'suspended') {
    void audio.resume()
  }
}

export type Cue = 'start' | 'done' | 'finish' | 'tick'

type Tone = { frequency: number; offset: number; duration: number }

/**
 * Short motifs, meant to be told apart from across the room:
 * start rises and repeats, done falls once, finish climbs a triad, and tick counts
 * down the last three seconds before a change.
 */
const tones: Record<Cue, Tone[]> = {
  start: [
    { frequency: 659, offset: 0, duration: 0.12 },
    { frequency: 880, offset: 0.16, duration: 0.12 },
    { frequency: 1175, offset: 0.32, duration: 0.24 },
    { frequency: 659, offset: 0.9, duration: 0.12 },
    { frequency: 880, offset: 1.06, duration: 0.12 },
    { frequency: 1175, offset: 1.22, duration: 0.32 },
  ],
  done: [
    { frequency: 880, offset: 0, duration: 0.15 },
    { frequency: 660, offset: 0.2, duration: 0.32 },
  ],
  finish: [
    { frequency: 523, offset: 0, duration: 0.16 },
    { frequency: 659, offset: 0.18, duration: 0.16 },
    { frequency: 784, offset: 0.36, duration: 0.5 },
  ],
  tick: [{ frequency: 587, offset: 0, duration: 0.08 }],
}

const vibrations: Record<Cue, number[]> = {
  start: [120, 80, 120, 80, 220, 350, 120, 80, 120, 80, 260],
  done: [220],
  finish: [90, 60, 90, 60, 90, 60, 320],
  tick: [40],
}

function vibrate(pattern: number[]): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return
  }

  navigator.vibrate(pattern)
}

export function playCue(cue: Cue = 'done'): void {
  if (!readSoundEnabled()) {
    return
  }

  vibrate(vibrations[cue])

  const audio = getContext()
  if (!audio) {
    return
  }

  if (audio.state === 'suspended') {
    void audio.resume()
  }

  for (const tone of tones[cue]) {
    const oscillator = audio.createOscillator()
    const gain = audio.createGain()
    const start = audio.currentTime + tone.offset

    oscillator.type = 'sine'
    oscillator.frequency.value = tone.frequency
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.3, start + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.duration)

    oscillator.connect(gain)
    gain.connect(audio.destination)
    oscillator.start(start)
    oscillator.stop(start + tone.duration + 0.02)
  }
}

/** Plays the tick when a countdown reaches 3, 2 or 1 seconds. Call it once per second. */
export function playCountdownTick(secondsLeft: number): void {
  if (secondsLeft >= 1 && secondsLeft <= 3) {
    playCue('tick')
  }
}
