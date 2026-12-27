import { equipmentIds, type EquipmentId } from '@/data/exercises'
import {
  easeOnAreaIds,
  experienceLevelIds,
  type EaseOnArea,
  type ExperienceLevel,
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
      experience: null,
      equipment: null,
      easeOn: null,
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
    }),
  )
}

export function clearProfile(): void {
  removeStored(PROFILE_KEY)
}

/** The options with the profile's answers over them. */
export function withProfile<
  T extends { experience: ExperienceLevel; equipment: EquipmentId[]; easeOn: EaseOnArea[] },
>(options: T, profile: ProfileAnswers | null): T {
  return {
    ...options,
    experience: profile?.experience ?? options.experience,
    equipment: [...(profile?.equipment ?? options.equipment)],
    easeOn: [...(profile?.easeOn ?? options.easeOn)],
  }
}
