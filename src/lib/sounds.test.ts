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

    const cues = ['start', 'done', 'switch', 'turn', 'soon', 'finish', 'tick'] as const
    cues.forEach((cue) => playCue(cue))

    expect(vibrate).toHaveBeenCalledTimes(cues.length)
    const patterns = vibrate.mock.calls.map(([pattern]) => JSON.stringify(pattern))
    expect(new Set(patterns).size).toBe(cues.length)
  })

  it('drops a cue the browser held back too long instead of playing it late', async () => {
    const createOscillator = vi.fn()
    let resumed = () => {}
    class HeldContext {
      state = 'interrupted'
      resume = () => new Promise<void>((resolve) => (resumed = resolve))
      createOscillator = createOscillator
    }
    vi.stubGlobal('AudioContext', HeldContext)
    vi.useFakeTimers()

    playCue('start')
    vi.setSystemTime(Date.now() + 5000)
    resumed()
    await vi.advanceTimersByTimeAsync(0)

    expect(createOscillator).not.toHaveBeenCalled()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('stays silent and still when cues are disabled', () => {
    const vibrate = vi.fn()
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vibrate })
    setSoundEnabled(false)

    playCue('start')

    expect(vibrate).not.toHaveBeenCalled()
  })
})
