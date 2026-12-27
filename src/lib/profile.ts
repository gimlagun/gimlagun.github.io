import { equipmentIds, type EquipmentId } from '@/data/exercises'
import {
  easeOnAreaIds,
  experienceLevelIds,
  otherCardioIds,
  type EaseOnArea,
  type ExperienceLevel,
  type OtherCardio,
} from '@/data/planTemplates'
import { readJson, removeStored, writeJson } from './storage'
import { isRecord, isTimestamp } from './validators'

const PROFILE_KEY = 'profile'

/** What the user says about themselves. Every answer is optional: null means not answered. */
export type ProfileAnswers = {
  experience: ExperienceLevel | null
  equipment: EquipmentId[] | null
  /** An empty list is an answer: nothing to go easy on. */
  easeOn: EaseOnArea[] | null
  /** Whether routines include a balance exercise. Null goes by age: read it with `wantsBalance`. */
  balance: boolean | null
  otherCardio: OtherCardio | null
  birthYear: number | null
  bodyWeightKg: number | null
}

const NO_ANSWERS: ProfileAnswers = {
  experience: null,
  equipment: null,
  easeOn: null,
  balance: null,
  otherCardio: null,
  birthYear: null,
  bodyWeightKg: null,
}

export const MIN_BIRTH_YEAR = 1900
export const MIN_BODY_WEIGHT_KG = 20
export const MAX_BODY_WEIGHT_KG = 400

/** From this age on, guidelines ask for balance work: docs/routine-generator.md, "Balance work". */
const BALANCE_AGE = 65

function numberWithin(value: unknown, min: number, max: number): number | null {
  return typeof value === 'number' && value >= min && value <= max ? value : null
}

export type Profile = ProfileAnswers & { updatedAt: string }

/** Drops what it cannot read, answer by answer. Null when no answer is left. */
export function readProfile(value: unknown): Profile | null {
  if (!isRecord(value)) {
    return null
  }

  const { equipment, easeOn } = value
  const answers: ProfileAnswers = {
    experience: experienceLevelIds.find((id) => id === value.experience) ?? null,
    equipment: Array.isArray(equipment)
      ? equipmentIds.filter((id) => equipment.includes(id))
      : null,
    easeOn: Array.isArray(easeOn) ? easeOnAreaIds.filter((id) => easeOn.includes(id)) : null,
    balance: typeof value.balance === 'boolean' ? value.balance : null,
    otherCardio: otherCardioIds.find((id) => id === value.otherCardio) ?? null,
    birthYear: Number.isInteger(value.birthYear)
      ? numberWithin(value.birthYear, MIN_BIRTH_YEAR, new Date().getFullYear())
      : null,
    bodyWeightKg: numberWithin(value.bodyWeightKg, MIN_BODY_WEIGHT_KG, MAX_BODY_WEIGHT_KG),
  }

  return Object.values(answers).every((answer) => answer === null)
    ? null
    : {
        ...answers,
        updatedAt: isTimestamp(value.updatedAt) ? value.updatedAt : new Date(0).toISOString(),
      }
}

export function loadProfile(): Profile | null {
  return readProfile(readJson<unknown>(PROFILE_KEY, null))
}

/** Stores a profile as it is, for a backup or a sync. Null removes it. */
export function storeProfile(profile: Profile | null): boolean {
  if (!profile) {
    clearProfile()
    return true
  }

  return writeJson(PROFILE_KEY, profile)
}

/** Changes some answers and keeps the rest. */
export function updateProfile(patch: Partial<ProfileAnswers>): boolean {
  const current = loadProfile()
  return storeProfile(
    readProfile({
      ...NO_ANSWERS,
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
    }),
  )
}

function reachesBalanceAge(birthYear: number | null, currentYear: number): boolean {
  return birthYear !== null && currentYear - birthYear >= BALANCE_AGE
}

/**
 * The balance answer, or what the age says without one. Worked out each time, so that nobody misses
 * a birthday. Null when neither says anything.
 */
export function wantsBalance(
  profile: Pick<ProfileAnswers, 'balance' | 'birthYear'> | null,
  currentYear = new Date().getFullYear(),
): boolean | null {
  if (!profile) {
    return null
  }
  return profile.balance ?? (reachesBalanceAge(profile.birthYear, currentYear) ? true : null)
}

/**
 * The changes a new birth year brings. One that reaches the age for balance work leaves that to the
 * age, and turns jumps off: an answer the user sees and can take back, so it happens only once.
 */
export function birthYearPatch(
  profile: ProfileAnswers | null,
  birthYear: number | null,
  currentYear = new Date().getFullYear(),
): Partial<ProfileAnswers> {
  const reaches = (year: number | null) => reachesBalanceAge(year, currentYear)
  if (!reaches(birthYear) || reaches(profile?.birthYear ?? null)) {
    return { birthYear }
  }

  return {
    birthYear,
    balance: null,
    easeOn: [...new Set<EaseOnArea>([...(profile?.easeOn ?? []), 'jumping'])],
  }
}

export function clearProfile(): void {
  removeStored(PROFILE_KEY)
}

/** The options with the profile's answers over them. */
export function withProfile<
  T extends {
    experience: ExperienceLevel
    equipment: EquipmentId[]
    easeOn: EaseOnArea[]
    balance?: boolean
  },
>(options: T, profile: ProfileAnswers | null): T {
  const balance = wantsBalance(profile) ?? options.balance

  return {
    ...options,
    ...(balance === undefined ? {} : { balance }),
    experience: profile?.experience ?? options.experience,
    equipment: [...(profile?.equipment ?? options.equipment)],
    easeOn: [...(profile?.easeOn ?? options.easeOn)],
  }
}
