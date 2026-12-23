import { afterEach, describe, expect, it, vi } from 'vitest'
import { playCue, primeSounds, readSoundEnabled, setSoundEnabled } from './sounds'

afterEach(() => {
  Reflect.deleteProperty(navigator, 'vibrate')
  window.localStorage.clear()
})

describe('sounds', () => {
  it('defaults to enabled and persists the preference', () => {
    expect(readSoundEnabled()).toBe(true)

    setSoundEnabled(false)
    expect(readSoundEnabled()).toBe(false)
  })

  it('does nothing without the Web Audio API', () => {
    expect(() => {
      primeSounds()
      playCue('done')
      playCue('start')
    }).not.toThrow()
  })

  it('vibrates with a distinct pattern per cue', () => {
    const vibrate = vi.fn()
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vibrate })

    playCue('start')
    playCue('done')
    playCue('finish')

    expect(vibrate).toHaveBeenCalledTimes(3)
    const patterns = vibrate.mock.calls.map(([pattern]) => JSON.stringify(pattern))
    expect(new Set(patterns).size).toBe(3)
  })

  it('stays silent and still when cues are disabled', () => {
    const vibrate = vi.fn()
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vibrate })
    setSoundEnabled(false)

    playCue('start')

    expect(vibrate).not.toHaveBeenCalled()
  })
})
