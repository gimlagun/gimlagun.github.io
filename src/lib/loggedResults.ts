import { readValidatedList } from './persistence'
import { removeStored, writeJson } from './storage'
import { isLoggedResult } from './validators'
import { createId, type Metric, type PerformedItem } from './routines'

/**
 * One exercise result the user did outside the app: several sets of the same
 * exercise, recorded by hand so they count in progress like a finished session.
 */
export type LoggedSet = {
  value: number
  weightKg: number | null
}

export type LoggedResult = {
  id: string
  exerciseName: string
  /** Catalog entry behind the name, when it was picked from the catalog. */
  catalogId: string | null
  metric: Metric
  /** One entry per set, in the order they were done. */
  sets: LoggedSet[]
  /** When the exercise happened; drives progress ordering and history dates. */
  performedAt: string
  createdAt: string
}

const LOGGED_RESULTS_KEY = 'loggedResults'

export function loadLoggedResults(): LoggedResult[] {
  return readValidatedList(LOGGED_RESULTS_KEY, isLoggedResult)
}

export function saveLoggedResults(results: LoggedResult[]): boolean {
  return writeJson(LOGGED_RESULTS_KEY, results)
}

export function appendLoggedResult(result: LoggedResult): boolean {
  return saveLoggedResults([result, ...loadLoggedResults()])
}

export function removeLoggedResult(id: string): boolean {
  return saveLoggedResults(loadLoggedResults().filter((result) => result.id !== id))
}

export function clearLoggedResults(): void {
  removeStored(LOGGED_RESULTS_KEY)
}

export function createLoggedResult(input: Omit<LoggedResult, 'id' | 'createdAt'>): LoggedResult {
  return { ...input, id: createId(), createdAt: new Date().toISOString() }
}

/** The sets of one logged result as performed items, so progress can read them. */
export function loggedResultItems(result: LoggedResult): PerformedItem[] {
  return result.sets.map((set, index) => ({
    blockId: result.id,
    exerciseName: result.exerciseName,
    catalogId: result.catalogId,
    roundIndex: 0,
    setIndex: index,
    side: null,
    target: { metric: result.metric, value: set.value, weightKg: set.weightKg, rpe: null },
    actual: {
      value: set.value,
      weightKg: set.weightKg,
      rpe: null,
      durationSeconds: null,
    },
    completedAt: result.performedAt,
  }))
}
