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

type Cue = 'start' | 'done'

export function playCue(cue: Cue = 'done'): void {
  if (!readSoundEnabled()) {
    return
  }

  const audio = getContext()
  if (!audio) {
    return
  }

  if (audio.state === 'suspended') {
    void audio.resume()
  }

  const beep = (frequency: number, offset: number, duration: number) => {
    const oscillator = audio.createOscillator()
    const gain = audio.createGain()
    const start = audio.currentTime + offset

    oscillator.type = 'sine'
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.2, start + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)

    oscillator.connect(gain)
    gain.connect(audio.destination)
    oscillator.start(start)
    oscillator.stop(start + duration + 0.02)
  }

  if (cue === 'done') {
    beep(880, 0, 0.15)
    beep(1174, 0.2, 0.25)
  } else {
    beep(523, 0, 0.12)
  }
}
