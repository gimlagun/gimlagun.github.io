import { readJson, removeStored, writeJson } from './storage'
import { isRecord, isRoutineBlock } from './validators'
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
