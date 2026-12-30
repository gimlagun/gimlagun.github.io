import { equipmentIds, sportIds } from '@/data/exercises'
import {
  easeOnAreaIds,
  experienceLevelIds,
  generatorGoalIds,
  otherCardioIds,
} from '@/data/planTemplates'
import type { GeneratorOptions } from './planGenerator'
import { readJson, removeStored, writeJson } from './storage'
import { isTimesPerWeek } from './validators'

const OPTIONS_KEY = 'planGeneratorOptions'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/** The last answers, or null when there are none or they no longer parse. */
export function loadGeneratorOptions(): GeneratorOptions | null {
  const stored = readJson<unknown>(OPTIONS_KEY, null)
  if (!isRecord(stored)) {
    return null
  }

  const goal = generatorGoalIds.find((id) => id === stored.goal)
  const experience = experienceLevelIds.find((id) => id === stored.experience)
  const sessionMinutes = typeof stored.sessionMinutes === 'number' ? stored.sessionMinutes : 0

  if (!goal || !experience || sessionMinutes <= 0) {
    return null
  }

  const equipment = Array.isArray(stored.equipment)
    ? stored.equipment.filter((item) => equipmentIds.some((id) => id === item))
    : []
  const easeOn = Array.isArray(stored.easeOn)
    ? stored.easeOn.filter((item) => easeOnAreaIds.some((id) => id === item))
    : []
  const sport = sportIds.find((id) => id === stored.sport) ?? null
  const otherCardio = otherCardioIds.find((id) => id === stored.otherCardio)

  return {
    goal,
    sport,
    experience,
    // Answers from before plans counted times a week have none: the usual three.
    timesPerWeek: isTimesPerWeek(stored.timesPerWeek) ? stored.timesPerWeek : 3,
    sessionMinutes,
    equipment,
    easeOn,
    ...(typeof stored.balance === 'boolean' ? { balance: stored.balance } : {}),
    ...(otherCardio ? { otherCardio } : {}),
  }
}

export function saveGeneratorOptions(options: GeneratorOptions): void {
  writeJson(OPTIONS_KEY, options)
}

export function clearGeneratorOptions(): void {
  removeStored(OPTIONS_KEY)
}
