import { afterEach, describe, expect, it } from 'vitest'
import {
  birthYearPatch,
  clearProfile,
  loadProfile,
  readProfile,
  storeProfile,
  updateProfile,
  wantsBalance,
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
      balance: null,
      otherCardio: null,
      birthYear: null,
      bodyWeightKg: null,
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
    updateProfile({ experience: 'advanced' })
    expect(withProfile(options, loadProfile())).toEqual({ ...options, experience: 'advanced' })
  })

  it('puts the balance answer over the options, and only when there is one', () => {
    updateProfile({ balance: false })
    expect(withProfile({ ...options, balance: true }, loadProfile()).balance).toBe(false)
    expect('balance' in withProfile(options, null)).toBe(false)
  })

  it('keeps numbers within their ranges and drops the rest', () => {
    const nextYear = new Date().getFullYear() + 1
    const kept = readProfile({ birthYear: 1900, bodyWeightKg: 400, balance: true })

    expect(kept).toMatchObject({ birthYear: 1900, bodyWeightKg: 400, balance: true })
    for (const garbage of [
      { birthYear: 1899 },
      { birthYear: nextYear },
      { birthYear: 1950.5 },
      { birthYear: '1950' },
      { bodyWeightKg: 19 },
      { bodyWeightKg: 401 },
      { bodyWeightKg: Number.NaN },
      { balance: 'yes' },
      { otherCardio: 'loads' },
    ]) {
      expect(readProfile(garbage)).toBeNull()
    }
  })
})

describe('birthYearPatch', () => {
  const answers = (birthYear: number | null) => ({
    experience: null,
    equipment: null,
    easeOn: ['knees' as const],
    balance: null,
    otherCardio: null,
    birthYear,
    bodyWeightKg: null,
  })

  it('leaves balance to the age and turns jumps off on reaching 65, keeping what was there', () => {
    const patch = { birthYear: 1961, balance: null, easeOn: ['knees', 'jumping'] }

    expect(birthYearPatch(answers(null), 1961, 2026)).toEqual(patch)
    expect(birthYearPatch(answers(1990), 1961, 2026)).toEqual(patch)
    expect(birthYearPatch(null, 1961, 2026)).toEqual({ ...patch, easeOn: ['jumping'] })
  })

  it('does it once, and not for younger or cleared years', () => {
    expect(birthYearPatch(answers(1950), 1955, 2026)).toEqual({ birthYear: 1955 })
    expect(birthYearPatch(null, 1962, 2026)).toEqual({ birthYear: 1962 })
    expect(birthYearPatch(answers(1950), null, 2026)).toEqual({ birthYear: null })
  })
})

describe('wantsBalance', () => {
  it('starts in the year of the 65th birthday, whenever the birth year was saved', () => {
    const profile = { balance: null, birthYear: 1962 }

    expect(wantsBalance(profile, 2026)).toBeNull()
    expect(wantsBalance(profile, 2027)).toBe(true)
  })

  it('leaves the last word to the answer', () => {
    expect(wantsBalance({ balance: false, birthYear: 1950 }, 2026)).toBe(false)
    expect(wantsBalance({ balance: true, birthYear: 1990 }, 2026)).toBe(true)
    expect(wantsBalance({ balance: null, birthYear: null }, 2026)).toBeNull()
    expect(wantsBalance(null, 2026)).toBeNull()
  })

  it('reaches the options of the generators', () => {
    updateProfile({ birthYear: 1950 })
    expect(withProfile(options, loadProfile())).toMatchObject({ balance: true })

    updateProfile({ balance: false })
    expect(withProfile(options, loadProfile())).toMatchObject({ balance: false })
  })
})
