import { equipmentIds, type EquipmentId } from '@/data/exercises'
import {
  easeOnAreaIds,
  experienceLevelIds,
  type EaseOnArea,
  type ExperienceLevel,
} from '@/data/planTemplates'
import { readJson, removeStored, writeJson } from './storage'
import { isDateKey } from './dateKey'
import type { RecentTraining } from '@/lib/recentTraining'
import type { GeneratorNote, GeneratorOptions } from './planGenerator'
import { parsePlanSource, type ExerciseOverride, type PlanSource } from './planSource'
import type { PlanSwaps } from './planSwaps'
import { isRoutineGeneratorOptions, type RoutineGeneratorOptions } from './routineGeneratorOptions'
import { isBlock } from './blockValidation'
import type { Block } from './blockModel'
import { createExercise } from './blockHelpers'
import { isPlanGeneratorConfig, isReadySeconds, isRecord } from './validators'

const FORM_DRAFTS_KEY = 'form-drafts'

/** The unsaved content of the routine editor. */
export type RoutineDraft = {
  name: string
  description: string
  blocks: Block[]
  /** Seconds to get into position; null, or missing in an older draft, follows the setting. */
  readySeconds?: number | null
}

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

/** What was chosen for a ready-made plan and not saved: its days, name and start date. */
export type LibraryPlanDraft = {
  weekdays: number[]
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

/** The page that changes a routine with AI: the request, the answer and what its review changed. */
export type RoutineImportDraft = {
  request: string
  sessionMinutes: number
  experience: ExperienceLevel
  equipment: EquipmentId[]
  easeOn: EaseOnArea[]
  /** Adds recent training to the prompt. */
  includeTraining: boolean
  answer: string
  /** The review was open. */
  reviewing: boolean
  overrides: Record<string, ExerciseOverride>
  /** The blocks once the user changed them in the review. */
  edited: Block[] | null
  name: string | null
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

/**
 * A block as the editor holds it: its exercises may still be none while it is being filled in. A
 * draft of an older version of the app does not match and is dropped without a word.
 */
function isDraftBlock(value: unknown): boolean {
  if (!isRecord(value)) {
    return false
  }

  const isEmpty = Array.isArray(value.exercises) && value.exercises.length === 0
  return isBlock({ ...value, ...(isEmpty ? { exercises: [createExercise()] } : {}) })
}

export function isRoutineDraft(value: unknown): value is RoutineDraft {
  return (
    isRecord(value) &&
    typeof value.name === 'string' &&
    typeof value.description === 'string' &&
    (value.readySeconds === undefined ||
      value.readySeconds === null ||
      isReadySeconds(value.readySeconds)) &&
    Array.isArray(value.blocks) &&
    value.blocks.every(isDraftBlock)
  )
}

/** The routine generator's result once the user changed it, with what it was made from. */
export type RoutineGeneratorDraft = {
  options: RoutineGeneratorOptions
  blocks: Block[]
  /** The history it was generated with: a later workout must not rename what was edited. */
  recent?: RecentTraining
}

export function isRoutineGeneratorDraft(value: unknown): value is RoutineGeneratorDraft {
  return (
    isRecord(value) &&
    isRoutineGeneratorOptions(value.options) &&
    Array.isArray(value.blocks) &&
    value.blocks.length > 0 &&
    value.blocks.every(isBlock) &&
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

export function isRoutineImportDraft(value: unknown): value is RoutineImportDraft {
  return (
    isRecord(value) &&
    typeof value.request === 'string' &&
    isCount(value.sessionMinutes) &&
    value.sessionMinutes > 0 &&
    experienceLevelIds.some((id) => id === value.experience) &&
    Array.isArray(value.equipment) &&
    value.equipment.every((item) => equipmentIds.some((id) => id === item)) &&
    Array.isArray(value.easeOn) &&
    value.easeOn.every((item) => easeOnAreaIds.some((id) => id === item)) &&
    typeof value.includeTraining === 'boolean' &&
    typeof value.answer === 'string' &&
    typeof value.reviewing === 'boolean' &&
    isRecord(value.overrides) &&
    Object.values(value.overrides).every((choice) => typeof choice === 'string') &&
    (value.edited === null ||
      (Array.isArray(value.edited) && value.edited.length > 0 && value.edited.every(isBlock))) &&
    isNullableString(value.name)
  )
}
