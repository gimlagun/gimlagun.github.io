import { afterEach, describe, expect, it } from 'vitest'
import {
  clearProfile,
  loadProfile,
  readProfile,
  storeProfile,
  updateProfile,
  withProfile,
} from './profile'

const options = {
  experience: 'beginner' as const,
  equipment: ['bodyweight' as const],
  easeOn: ['knees' as const],
  sessionMinutes: 30,
}

afterEach(() => {
  window.localStorage.clear()
})

describe('profile', () => {
  it('keeps partial answers and changes only what it is told', () => {
    updateProfile({ experience: 'advanced' })
    updateProfile({ easeOn: ['jumping'] })

    expect(loadProfile()).toMatchObject({
      experience: 'advanced',
      equipment: null,
      easeOn: ['jumping'],
    })
  })

  it('drops what it cannot read, answer by answer', () => {
    expect(
      readProfile({ experience: 'expert', equipment: ['barbell', 'sofa'], easeOn: 'knees' }),
    ).toEqual({
      experience: null,
      equipment: ['barbell'],
      easeOn: null,
      updatedAt: new Date(0).toISOString(),
    })
    expect(readProfile({ experience: 'expert' })).toBeNull()
    expect(readProfile('profile')).toBeNull()
  })

  it('is gone after clearing, by any route', () => {
    updateProfile({ experience: 'advanced' })
    clearProfile()
    expect(loadProfile()).toBeNull()

    updateProfile({ experience: 'advanced' })
    storeProfile(null)
    expect(loadProfile()).toBeNull()

    updateProfile({ experience: 'advanced' })
    updateProfile({ experience: null })
    expect(loadProfile()).toBeNull()
  })

  it('takes an empty list as an answer', () => {
    updateProfile({ easeOn: [] })

    expect(loadProfile()?.easeOn).toEqual([])
    expect(withProfile(options, loadProfile()).easeOn).toEqual([])
  })

  it('puts only the given answers over the options', () => {
    expect(withProfile(options, null)).toEqual(options)
    expect(withProfile(options, { experience: 'advanced', equipment: null, easeOn: null })).toEqual(
      { ...options, experience: 'advanced' },
    )
  })
})
