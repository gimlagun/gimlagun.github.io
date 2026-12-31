import { act } from '@testing-library/react'
import { vi } from 'vitest'

/** The browser offers to install, as Chrome does. */
export function offerInstall(outcome: 'accepted' | 'dismissed' = 'accepted') {
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: vi.fn().mockResolvedValue(undefined),
    userChoice: Promise.resolve({ outcome, platform: 'web' }),
  })
  act(() => void window.dispatchEvent(event))
  return event
}
