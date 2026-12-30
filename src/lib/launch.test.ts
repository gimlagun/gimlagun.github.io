import { afterEach, describe, expect, it } from 'vitest'
import { launchPath } from './launch'

const { origin } = window.location

describe('launchPath', () => {
  afterEach(() => window.history.replaceState(null, '', '/'))

  it('opens the screen of a shortcut', () => {
    expect(launchPath(`${origin}/log`)).toBe('/log')
  })

  it('keeps the routine that a shared link carries', () => {
    expect(launchPath(`${origin}/shared#r=2abc`)).toBe('/shared#r=2abc')
  })

  it('stays where it is when only the icon was pressed', () => {
    window.history.replaceState(null, '', '/workout/a')
    expect(launchPath(`${origin}/routines`)).toBeNull()
    expect(launchPath(undefined)).toBeNull()
  })

  it('stays on a screen that is already open', () => {
    window.history.replaceState(null, '', '/log')
    expect(launchPath(`${origin}/log`)).toBeNull()
  })

  it('ignores other sites', () => {
    expect(launchPath('https://example.com/log')).toBeNull()
  })
})
