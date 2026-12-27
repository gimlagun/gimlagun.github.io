import { equipmentIds, sportIds } from '@/data/exercises'
import { easeOnAreaIds, experienceLevelIds, otherCardioIds } from '@/data/planTemplates'
import type { GeneratorOptions } from './planGenerator'
import { withProfile, type ProfileAnswers } from './profile'
import {
  EARLIER_ROUTINES,
  routineFocusIds,
  routineGoalIds,
  routineMinutes,
  type RoutineRequest,
} from './routineGenerator'
import { readJson, removeStored, writeJson } from './storage'
import { isRecord } from './validators'

const OPTIONS_KEY = 'routineGeneratorOptions'

/** The answers of the routine generator, with the seed of the last routine they gave. */
export type RoutineGeneratorOptions = Omit<RoutineRequest, 'easyStart'> & {
  seed: number
  /** Seeds of the routines shown before it for the same answers, the latest first. */
  earlier?: number[]
  /** The answer about one break, by the day it began: the next one asks again. */
  comeback?: { since: string; easy: boolean }
}

function isOneOf<T>(ids: readonly T[], value: unknown): value is T {
  return ids.some((id) => id === value)
}

function isListOf<T>(ids: readonly T[], value: unknown): value is T[] {
  return Array.isArray(value) && value.every((item) => isOneOf(ids, item))
}

export function isRoutineGeneratorOptions(value: unknown): value is RoutineGeneratorOptions {
  return (
    isRecord(value) &&
    isOneOf(routineFocusIds, value.focus) &&
    (value.sport === undefined || isOneOf(sportIds, value.sport)) &&
    isOneOf(routineGoalIds, value.goal) &&
    isOneOf<number>(routineMinutes, value.minutes) &&
    isOneOf(experienceLevelIds, value.experience) &&
    isListOf(equipmentIds, value.equipment) &&
    isListOf(easeOnAreaIds, value.easeOn) &&
    (value.balance === undefined || typeof value.balance === 'boolean') &&
    (value.otherCardio === undefined || isOneOf(otherCardioIds, value.otherCardio)) &&
    (value.comeback === undefined ||
      (isRecord(value.comeback) &&
        typeof value.comeback.since === 'string' &&
        typeof value.comeback.easy === 'boolean')) &&
    Number.isSafeInteger(value.seed) &&
    (value.earlier === undefined ||
      (Array.isArray(value.earlier) && value.earlier.every(Number.isSafeInteger)))
  )
}

/** The answers with their next routine, which remembers the ones before it. */
export function withNextSeed(
  options: RoutineGeneratorOptions,
  seed: number,
): RoutineGeneratorOptions {
  return {
    ...options,
    seed,
    earlier: [options.seed, ...(options.earlier ?? [])].slice(0, EARLIER_ROUTINES),
  }
}

/** The last answers, or null when there are none or they no longer parse. */
export function loadRoutineGeneratorOptions(): RoutineGeneratorOptions | null {
  const stored = readJson<unknown>(OPTIONS_KEY, null)
  return isRoutineGeneratorOptions(stored) ? stored : null
}

export function saveRoutineGeneratorOptions(options: RoutineGeneratorOptions): void {
  writeJson(OPTIONS_KEY, options)
}

export function clearRoutineGeneratorOptions(): void {
  removeStored(OPTIONS_KEY)
}

/** `withProfile`, with the answers that only routines take. */
export function requestWithProfile<T extends RoutineRequest>(
  request: T,
  profile: ProfileAnswers | null,
): T {
  const next = withProfile(request, profile)
  const sports = profile?.sports ?? []
  // One of the profile's sports stays chosen; another gives way to them.
  const sport = next.sport && !sports.includes(next.sport) ? sports[0] : undefined
  return {
    ...next,
    ...(profile?.otherCardio ? { otherCardio: profile.otherCardio } : {}),
    ...(sport ? { sport } : {}),
  }
}

/** The answers to start from, out of what the app already knows about the user. */
export function initialRoutineRequest(known: GeneratorOptions): RoutineRequest {
  const { goal, sessionMinutes, experience, equipment, easeOn, balance } = known

  return {
    focus: 'auto',
    goal: goal === 'strength' || goal === 'muscle' ? goal : 'fitness',
    minutes: routineMinutes.reduce<number>(
      (best, minutes) =>
        Math.abs(minutes - sessionMinutes) < Math.abs(best - sessionMinutes) ? minutes : best,
      routineMinutes[0],
    ),
    experience,
    equipment: [...equipment],
    easeOn: [...easeOn],
    ...(balance === undefined ? {} : { balance }),
  }
}
