import { useSyncExternalStore } from 'react'
import { hasVoice, subscribeVoices } from '@/lib/voice'

/** Whether the device can speak this language. */
export function useHasVoice(language: string): boolean {
  return useSyncExternalStore(subscribeVoices, () => hasVoice(language))
}
