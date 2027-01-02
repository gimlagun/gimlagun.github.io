import { canPlayClips, playClips, stopClips } from './clipPlayer'
import { readJson, writeJson } from './storage'
import type { PhraseClip } from './voiceClips'
import {
  loadVoicePack,
  subscribeVoicePack,
  voicePackStatus,
  type VoicePackStatus,
} from './voicePack'

const VOICE_KEY = 'voice'

/** On until the user turns it off. It is only heard with the sound on and a voice for the language. */
export function readVoiceEnabled(): boolean {
  return readJson<boolean>(VOICE_KEY, true)
}

export function setVoiceEnabled(enabled: boolean): void {
  writeJson(VOICE_KEY, enabled)
  if (!enabled) {
    stopSpeaking()
  }
}

/** Something to say: as text for a voice of the device, and as the recorded clips that say it. */
export type Speech = { text: string; clips: string[] }

/** No phone or browser brings a Basque voice, so the app has its own. */
const hasRecordings = (language: string) => language.toLowerCase().split('-')[0] === 'eu'

function synthesis(): SpeechSynthesis | null {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
    ? window.speechSynthesis
    : null
}

/**
 * A voice of the device in this language. Voices that run on a server are left out: they need
 * a connection and would send the names of the exercises away. Another language is no
 * substitute, because nobody understands Basque read by a Spanish voice.
 */
function voiceFor(language: string): SpeechSynthesisVoice | null {
  const base = language.toLowerCase().split('-')[0]
  const voices = (synthesis()?.getVoices() ?? []).filter(
    (voice) => voice.localService && voice.lang.toLowerCase().split(/[-_]/)[0] === base,
  )
  return voices.find((voice) => voice.default) ?? voices[0] ?? null
}

export function hasVoice(language: string): boolean {
  return hasRecordings(language) ? canPlayClips() : voiceFor(language) !== null
}

/** Whether the voice is ready to speak. One of the device always is. */
export function voiceStatus(language: string): VoicePackStatus {
  return hasRecordings(language) ? voicePackStatus() : 'ready'
}

/** Gets the recordings ready, downloading them the first time. Call it when the voice is on. */
export function prepareVoice(language: string): void {
  if (hasRecordings(language) && canPlayClips()) {
    void loadVoicePack()
  }
}

/** Browsers load their voices late, and the recordings are downloaded. */
export function subscribeVoices(listener: () => void): () => void {
  const speech = synthesis()
  speech?.addEventListener?.('voiceschanged', listener)
  const unsubscribe = subscribeVoicePack(listener)
  return () => {
    speech?.removeEventListener?.('voiceschanged', listener)
    unsubscribe()
  }
}

let pending: ReturnType<typeof setTimeout> | null = null

export function stopSpeaking(): void {
  if (pending !== null) {
    clearTimeout(pending)
    pending = null
  }
  synthesis()?.cancel()
  stopClips()
}

/** Says it after `delayMs`, in place of anything still being said: old news misleads. */
export function speak({ text, clips }: Speech, language: string, delayMs = 0): void {
  if (hasRecordings(language)) {
    if (canPlayClips()) {
      void playClips(clips, delayMs)
    }
    return
  }

  const speech = synthesis()
  const voice = voiceFor(language)
  if (!speech || !voice) {
    return
  }

  stopSpeaking()
  const say = () => {
    pending = null
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.voice = voice
    utterance.lang = voice.lang
    speech.speak(utterance)
  }

  // Said at once when it can be: iOS only lets speech begin inside a tap the first time.
  if (delayMs > 0) {
    pending = setTimeout(say, delayMs)
  } else {
    say()
  }
}

/** Lets the voice be heard when it is turned on, as soon as it is downloaded. */
export function confirmVoice(text: string, language: string, delayMs = 0): void {
  const clip: PhraseClip = 'say-on'
  if (hasRecordings(language) && canPlayClips()) {
    prepareVoice(language)
    void playClips([clip], delayMs, { patient: true })
  } else {
    speak({ text, clips: [clip] }, language, delayMs)
  }
}

let primed = false

/** iOS stays mute until something was said inside a tap: this says nothing, once. */
export function primeVoice(): void {
  const speech = synthesis()
  if (primed || !speech || !readVoiceEnabled()) {
    return
  }

  primed = true
  const silence = new SpeechSynthesisUtterance(' ')
  silence.volume = 0
  speech.speak(silence)
}
