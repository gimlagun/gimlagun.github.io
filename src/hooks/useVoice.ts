import { useSyncExternalStore } from 'react'
import { hasVoice, subscribeVoices, voiceStatus } from '@/lib/voice'

/** Whether the app can speak this language, and whether its voice is already on the device. */
export function useVoice(language: string) {
  return {
    hasVoice: useSyncExternalStore(subscribeVoices, () => hasVoice(language)),
    status: useSyncExternalStore(subscribeVoices, () => voiceStatus(language)),
  }
}
