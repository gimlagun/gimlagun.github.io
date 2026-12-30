import { equipmentIds, sportIds } from '@/data/exercises'
import {
  easeOnAreaIds,
  experienceLevelIds,
  generatorGoalIds,
  otherCardioIds,
} from '@/data/planTemplates'
import type { GeneratorOptions } from './planGenerator'
import { readJson, removeStored, writeJson } from './storage'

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
  const weekdays = Array.isArray(stored.weekdays)
    ? stored.weekdays.filter(
        (day): day is number =>
          typeof day === 'number' && Number.isInteger(day) && day >= 1 && day <= 7,
      )
    : []
  const sessionMinutes = typeof stored.sessionMinutes === 'number' ? stored.sessionMinutes : 0

  if (!goal || !experience || weekdays.length === 0 || sessionMinutes <= 0) {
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
    weekdays: [...new Set(weekdays)].sort((a, b) => a - b),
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
