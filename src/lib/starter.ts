import {
  defaultRoutineEstimatedMinutes,
  defaultRoutines,
  type DefaultRoutine,
} from '@/data/defaultRoutines'
import { equipmentPresetIds, equipmentPresets, type EquipmentPresetId } from '@/data/planTemplates'
import { matchesEquipment } from './filter'
import { readJson, removeStored, writeJson } from './storage'
import { isRecord } from './validators'

const STARTER_KEY = 'starter'

/** Session lengths offered on the first visit; the plan generator offers them too. */
export const starterMinutes = [20, 30, 45] as const

export type StarterMinutes = (typeof starterMinutes)[number]

/** What the user has and how long they have, answered on the home before the first workout. */
export type StarterAnswers = { equipment: EquipmentPresetId; minutes: StarterMinutes }

export const defaultStarterAnswers: StarterAnswers = { equipment: 'full-gym', minutes: 30 }

/** The last answers, or null when none were given or they no longer parse. */
export function loadStarterAnswers(): StarterAnswers | null {
  const stored = readJson<unknown>(STARTER_KEY, null)
  if (!isRecord(stored)) {
    return null
  }

  const equipment = equipmentPresetIds.find((id) => id === stored.equipment)
  const minutes = starterMinutes.find((value) => value === stored.minutes)
  return equipment && minutes ? { equipment, minutes } : null
}

export function saveStarterAnswers(answers: StarterAnswers): void {
  writeJson(STARTER_KEY, answers)
}

export function clearStarterAnswers(): void {
  removeStored(STARTER_KEY)
}

/** Lower is better: close to the time, easy to begin with, and using what the user has. */
function mismatch(routine: DefaultRoutine, answers: StarterAnswers): number {
  // Estimates come in five-minute steps, so one step away is as good as exact.
  const time = Math.max(
    0,
    Math.abs(defaultRoutineEstimatedMinutes(routine) - answers.minutes) / 5 - 1,
  )
  const level = routine.levels.includes('beginner')
    ? 0
    : routine.levels.includes('intermediate')
      ? 3
      : 8
  const specific = routine.sports.length > 0 ? 4 : 0
  const ignoresEquipment =
    answers.equipment !== 'none' && matchesEquipment(equipmentPresets.none, routine.equipment)
      ? 2
      : 0

  return time + level + specific + ignoresEquipment
}

/**
 * Library routines the first visit never offers, because it asks only for equipment and time and
 * knows nothing else about the person.
 */
export const notForFirstVisit: ReadonlySet<string> = new Set([
  // Add-ons to another session, not a session of their own.
  'arms-express',
  'shoulders-and-calves-care',
  // Written for one group of people or one test, not for everybody.
  'muscle-and-bone',
  'physical-tests',
  'knee-friendly-strength',
  'daily-life-strength',
  'group-circuit',
  // It needs a rack and, better, somebody watching: for when the gym is familiar.
  'barbell-basics',
])

/** The first day of a second day ("-b"): the "-a" routine, or the one with no suffix. */
export function firstDayOf(routine: DefaultRoutine): DefaultRoutine | undefined {
  if (!routine.id.endsWith('-b')) {
    return undefined
  }

  const base = routine.id.slice(0, -2)
  return (
    defaultRoutines.find((item) => item.id === `${base}-a`) ??
    defaultRoutines.find((item) => item.id === base)
  )
}

/**
 * The same list with every second day right after its first day, when both are in it and `together`
 * says they belong to the same part of the list.
 */
export function pairDays(
  ordered: readonly DefaultRoutine[],
  together: (first: DefaultRoutine, second: DefaultRoutine) => boolean,
): DefaultRoutine[] {
  const result = [...ordered]
  for (const routine of ordered) {
    const first = firstDayOf(routine)
    if (first && result.includes(first) && together(first, routine)) {
      result.splice(result.indexOf(routine), 1)
      result.splice(result.indexOf(first) + 1, 0, routine)
    }
  }
  return result
}

/**
 * Library routines to start with, best match first. Ties keep the library order. A second day never
 * ranks better than its first day, comes right after it on a tie, and is not offered without it.
 */
export function starterRoutines(answers: StarterAnswers, count = 3): DefaultRoutine[] {
  const candidates = defaultRoutines.filter(
    (routine) =>
      !notForFirstVisit.has(routine.id) &&
      matchesEquipment(equipmentPresets[answers.equipment], routine.equipment),
  )
  const scores = new Map(candidates.map((routine) => [routine, mismatch(routine, answers)]))
  const position = (routine: DefaultRoutine) => defaultRoutines.indexOf(routine)

  return candidates
    .flatMap((routine) => {
      const first = firstDayOf(routine)
      if (!first) {
        return routine.id.endsWith('-b')
          ? []
          : [{ routine, score: scores.get(routine) ?? 0, at: position(routine), second: 0 }]
      }

      const firstScore = scores.get(first)
      if (firstScore === undefined) {
        return []
      }

      return [
        {
          routine,
          score: Math.max(scores.get(routine) ?? 0, firstScore),
          at: position(first),
          second: 1,
        },
      ]
    })
    .sort((a, b) => a.score - b.score || a.at - b.at || a.second - b.second)
    .slice(0, count)
    .map(({ routine }) => routine)
}
