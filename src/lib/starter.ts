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

/** Library routines to start with, best match first. Ties keep the library order. */
export function starterRoutines(answers: StarterAnswers, count = 3): DefaultRoutine[] {
  return defaultRoutines
    .filter((routine) => matchesEquipment(equipmentPresets[answers.equipment], routine.equipment))
    .map((routine) => ({ routine, score: mismatch(routine, answers) }))
    .sort((a, b) => a.score - b.score)
    .slice(0, count)
    .map(({ routine }) => routine)
}
