import { readJson, writeJson } from './storage'

const VOICE_KEY = 'voice'

/** Off until the user asks for it: a phone that starts talking in a gym is a surprise. */
export function readVoiceEnabled(): boolean {
  return readJson<boolean>(VOICE_KEY, false)
}

export function setVoiceEnabled(enabled: boolean): void {
  writeJson(VOICE_KEY, enabled)
  if (!enabled) {
    stopSpeaking()
  }
}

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
  return voiceFor(language) !== null
}

/** Browsers load their voices late: the list may be empty at first. */
export function subscribeVoices(listener: () => void): () => void {
  const speech = synthesis()
  speech?.addEventListener?.('voiceschanged', listener)
  return () => speech?.removeEventListener?.('voiceschanged', listener)
}

let pending: ReturnType<typeof setTimeout> | null = null

export function stopSpeaking(): void {
  if (pending !== null) {
    clearTimeout(pending)
    pending = null
  }
  synthesis()?.cancel()
}

/** Says `text` after `delayMs`, in place of anything still being said: old news misleads. */
export function speak(text: string, language: string, delayMs = 0): void {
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
