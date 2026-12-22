import { afterEach, describe, expect, it } from 'vitest'
import { playCue, primeSounds, readSoundEnabled, setSoundEnabled } from './sounds'

afterEach(() => {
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
})
