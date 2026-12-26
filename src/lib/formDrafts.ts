import { equipmentIds, type EquipmentId } from '@/data/exercises'
import { experienceLevelIds, type ExperienceLevel } from '@/data/planTemplates'
import { readJson, removeStored, writeJson } from './storage'
import { isDateKey } from './dateKey'
import type { RecentTraining } from '@/lib/recentTraining'
import type { GeneratorNote, GeneratorOptions } from './planGenerator'
import { parsePlanSource, type ExerciseOverride, type PlanSource } from './planSource'
import type { PlanSwaps } from './planSwaps'
import { isRoutineGeneratorOptions, type RoutineGeneratorOptions } from './routineGeneratorOptions'
import { isPlanGeneratorConfig, isRecord, isRoutineBlock } from './validators'
import { createExercise, type RoutineBlock } from './routines'

const FORM_DRAFTS_KEY = 'form-drafts'

/** The unsaved content of the routine editor. */
export type RoutineDraft = { name: string; description: string; blocks: RoutineBlock[] }

/** The unsaved content of the plan editor. Days map a weekday to a select value. */
export type PlanDraft = {
  name: string
  description: string
  startDate: string
  dayRoutines: Record<number, string>
}

/** The unsaved preview of the plan generator: the plan, its answers and the user's changes. */
export type GeneratedPlanDraft = {
  source: PlanSource
  notes: GeneratorNote[]
  options: GeneratorOptions
  seed: number
  swaps: PlanSwaps
  generation: number
  dayVariation: number
  edited: boolean
  name: string | null
  startDate: string | null
}

/** The unsaved changes to a ready-made plan: its days, swaps, name and start date. */
export type LibraryPlanDraft = {
  weekdays: number[]
  swaps: PlanSwaps
  name: string | null
  startDate: string | null
}

/** The unsaved refresh of a plan: its seed, the exercises kept, the user's edits, name and start. */
export type RefreshDraft = {
  seed: number
  kept: string[]
  edits: PlanSwaps
  name: string | null
  startDate: string | null
}

/** The AI plan page: the answers, the pasted AI answer and the choices made in its review. */
export type PlanImportDraft = {
  goal: string
  weekdays: number[]
  sessionMinutes: number
  experience: ExperienceLevel
  equipment: EquipmentId[]
  notes: string
  /** Adds recent training to the prompt. */
  includeTraining: boolean
  answer: string
  /** The review was open. */
  reviewing: boolean
  overrides: Record<string, ExerciseOverride>
  swaps: PlanSwaps
  /** The change being asked for in the review. */
  request: string
  name: string | null
  startDate: string | null
}

function loadDrafts(): Record<string, unknown> {
  const stored = readJson<unknown>(FORM_DRAFTS_KEY, {})
  return isRecord(stored) ? stored : {}
}

/** The draft of one form, or null when there is none or it no longer matches the current shape. */
export function loadFormDraft<T>(key: string, isDraft: (value: unknown) => value is T): T | null {
  const draft = loadDrafts()[key]
  return isDraft(draft) ? draft : null
}

/** Every valid draft whose key starts with `prefix`, by the rest of the key. */
export function loadFormDraftsWithPrefix<T>(
  prefix: string,
  isDraft: (value: unknown) => value is T,
): Map<string, T> {
  const found = new Map<string, T>()
  for (const [key, draft] of Object.entries(loadDrafts())) {
    if (key.startsWith(prefix) && isDraft(draft)) {
      found.set(key.slice(prefix.length), draft)
    }
  }

  return found
}

/** Returns false when the draft could not be stored. */
export function saveFormDraft(key: string, draft: unknown): boolean {
  return writeJson(FORM_DRAFTS_KEY, { ...loadDrafts(), [key]: draft })
}

export function removeFormDraft(key: string): void {
  const drafts = loadDrafts()
  if (!(key in drafts)) {
    return
  }

  const rest = Object.fromEntries(Object.entries(drafts).filter(([id]) => id !== key))
  if (Object.keys(rest).length === 0) {
    removeStored(FORM_DRAFTS_KEY)
  } else {
    writeJson(FORM_DRAFTS_KEY, rest)
  }
}

export function clearFormDrafts(): void {
  removeStored(FORM_DRAFTS_KEY)
}

/** A block as the editor holds it: its lists may still be empty while it is being filled in. */
function isDraftBlock(value: unknown): boolean {
  if (!isRecord(value)) {
    return false
  }

  const isEmpty = (list: unknown) => Array.isArray(list) && list.length === 0

  return isRoutineBlock({
    ...value,
    ...(isEmpty(value.exercises) ? { exercises: [createExercise()] } : {}),
    ...(isEmpty(value.scheme) ? { scheme: [1] } : {}),
  })
}

export function isRoutineDraft(value: unknown): value is RoutineDraft {
  return (
    isRecord(value) &&
    typeof value.name === 'string' &&
    typeof value.description === 'string' &&
    Array.isArray(value.blocks) &&
    value.blocks.every(isDraftBlock)
  )
}

/** The unsaved blocks of a library routine the user changed on its page. */
export type LibraryRoutineDraft = { blocks: RoutineBlock[] }

export function isLibraryRoutineDraft(value: unknown): value is LibraryRoutineDraft {
  return (
    isRecord(value) &&
    Array.isArray(value.blocks) &&
    value.blocks.length > 0 &&
    value.blocks.every(isRoutineBlock)
  )
}

/** The routine generator's result once the user changed it, with what it was made from. */
export type RoutineGeneratorDraft = {
  options: RoutineGeneratorOptions
  blocks: RoutineBlock[]
  /** The history it was generated with: a later workout must not rename what was edited. */
  recent?: RecentTraining
}

export function isRoutineGeneratorDraft(value: unknown): value is RoutineGeneratorDraft {
  return (
    isRecord(value) &&
    isRoutineGeneratorOptions(value.options) &&
    Array.isArray(value.blocks) &&
    value.blocks.length > 0 &&
    value.blocks.every(isRoutineBlock) &&
    (value.recent === undefined || isRecord(value.recent))
  )
}

export function isPlanDraft(value: unknown): value is PlanDraft {
  return (
    isRecord(value) &&
    typeof value.name === 'string' &&
    typeof value.description === 'string' &&
    typeof value.startDate === 'string' &&
    isRecord(value.dayRoutines) &&
    Object.values(value.dayRoutines).every((choice) => typeof choice === 'string')
  )
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

function isWeekdays(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((day) => isCount(day) && day >= 1 && day <= 7)
  )
}

function isBlockEdit(value: unknown): boolean {
  if (!isRecord(value) || !isCount(value.blockIndex)) {
    return false
  }

  if ('sets' in value) {
    return isCount(value.sets)
  }

  if (!isCount(value.exerciseIndex)) {
    return false
  }

  if ('exerciseId' in value) {
    return typeof value.exerciseId === 'string'
  }

  return 'value' in value ? isCount(value.value) : value.remove === true
}

function isPlanSwaps(value: unknown): value is PlanSwaps {
  return (
    isRecord(value) &&
    Object.values(value).every((list) => Array.isArray(list) && list.every(isBlockEdit))
  )
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string'
}

function isNullableDate(value: unknown): value is string | null {
  return value === null || isDateKey(value)
}

function isGeneratorNote(value: unknown): value is GeneratorNote {
  return (
    isRecord(value) &&
    typeof value.code === 'string' &&
    (value.detail === undefined || typeof value.detail === 'string')
  )
}

export function isGeneratedPlanDraft(value: unknown): value is GeneratedPlanDraft {
  return (
    isRecord(value) &&
    isRecord(value.source) &&
    parsePlanSource(JSON.stringify(value.source)).ok &&
    Array.isArray(value.notes) &&
    value.notes.every(isGeneratorNote) &&
    isPlanGeneratorConfig({ options: value.options, seed: value.seed }) &&
    isPlanSwaps(value.swaps) &&
    isCount(value.generation) &&
    isCount(value.dayVariation) &&
    typeof value.edited === 'boolean' &&
    isNullableString(value.name) &&
    isNullableDate(value.startDate)
  )
}

export function isLibraryPlanDraft(value: unknown): value is LibraryPlanDraft {
  return (
    isRecord(value) &&
    isWeekdays(value.weekdays) &&
    isPlanSwaps(value.swaps) &&
    isNullableString(value.name) &&
    isNullableDate(value.startDate)
  )
}

export function isRefreshDraft(value: unknown): value is RefreshDraft {
  return (
    isRecord(value) &&
    typeof value.seed === 'number' &&
    Number.isInteger(value.seed) &&
    Array.isArray(value.kept) &&
    value.kept.every((id) => typeof id === 'string') &&
    isPlanSwaps(value.edits) &&
    isNullableString(value.name) &&
    isNullableDate(value.startDate)
  )
}

export function isPlanImportDraft(value: unknown): value is PlanImportDraft {
  return (
    isRecord(value) &&
    typeof value.goal === 'string' &&
    isWeekdays(value.weekdays) &&
    isCount(value.sessionMinutes) &&
    value.sessionMinutes > 0 &&
    experienceLevelIds.some((id) => id === value.experience) &&
    Array.isArray(value.equipment) &&
    value.equipment.every((item) => equipmentIds.some((id) => id === item)) &&
    typeof value.notes === 'string' &&
    typeof value.includeTraining === 'boolean' &&
    typeof value.answer === 'string' &&
    typeof value.reviewing === 'boolean' &&
    isRecord(value.overrides) &&
    Object.values(value.overrides).every((choice) => typeof choice === 'string') &&
    isPlanSwaps(value.swaps) &&
    typeof value.request === 'string' &&
    isNullableString(value.name) &&
    isNullableDate(value.startDate)
  )
}
