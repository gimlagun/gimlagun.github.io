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
  /** Balance work always or never. Null goes by age. */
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

/** Until jumps go by steps, generators could give anyone a hard one. */
const NO_JUMPING_AGE = 65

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

/** Worked out each time, so that it moves by itself. Null without a birth year. */
export function profileAge(
  profile: Pick<ProfileAnswers, 'birthYear'> | null,
  currentYear = new Date().getFullYear(),
): number | null {
  return profile?.birthYear ? currentYear - profile.birthYear : null
}

/**
 * The changes a new birth year brings. One that reaches 65 turns jumps off: an answer the user sees
 * and can take back, so it happens only once.
 */
export function birthYearPatch(
  profile: ProfileAnswers | null,
  birthYear: number | null,
  currentYear = new Date().getFullYear(),
): Partial<ProfileAnswers> {
  const reaches = (year: number | null) =>
    (profileAge({ birthYear: year }, currentYear) ?? 0) >= NO_JUMPING_AGE
  if (!reaches(birthYear) || reaches(profile?.birthYear ?? null)) {
    return { birthYear }
  }

  return {
    birthYear,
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
  const balance = profile?.balance ?? options.balance

  return {
    ...options,
    ...(balance === undefined ? {} : { balance }),
    experience: profile?.experience ?? options.experience,
    equipment: [...(profile?.equipment ?? options.equipment)],
    easeOn: [...(profile?.easeOn ?? options.easeOn)],
  }
}
