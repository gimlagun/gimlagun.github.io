import { createRoutineFromDefault, type DefaultRoutine } from '@/data/defaultRoutines'
import { equipmentIds, exerciseCatalogById, type EquipmentId } from '@/data/exercises'
import { blockExercises } from './blocks'
import { exerciseCatalogId } from './exerciseRef'
import {
  isLibraryRoutineDraft,
  loadFormDraft,
  loadFormDraftsWithPrefix,
  removeFormDraft,
  saveFormDraft,
} from './formDrafts'
import type { Exercise, Routine, RoutineBlock, RoutineInput } from './routines'
import { isRecord } from './validators'

/** What the user has of a library routine: their copy, unsaved changes, or the library's own. */
export type LibraryVersion =
  | { kind: 'saved'; routine: Routine; changed: boolean }
  | { kind: 'draft'; routine: RoutineInput; changed: true }
  | { kind: 'original'; routine: RoutineInput; changed: false }

const DRAFT_PREFIX = 'library-routine:'

/**
 * Ids, weights and interval names are not what makes a routine a different one. Neither is the
 * order of the fields, which depends on where the block was built.
 */
function comparable(blocks: RoutineBlock[]): string {
  return JSON.stringify(blocks, function (this: { kind?: unknown }, key, value: unknown) {
    if (key === 'id' || key === 'weightKg' || (key === 'name' && this.kind === 'interval')) {
      return undefined
    }

    return isRecord(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)))
      : value
  })
}

/** Whether two block lists differ in more than ids, weights and interval names. */
export function blocksChanged(first: RoutineBlock[], second: RoutineBlock[]): boolean {
  return comparable(first) !== comparable(second)
}

function withExercises(
  block: RoutineBlock,
  change: (exercise: Exercise) => Exercise,
): RoutineBlock {
  switch (block.kind) {
    case 'sets':
      return { ...block, exercise: change(block.exercise) }
    case 'interval':
      return block
    default:
      return { ...block, exercises: block.exercises.map(change) }
  }
}

/** Fresh blocks of the library routine, keeping the user's weight for exercises both have. */
export function originalBlocks(
  library: DefaultRoutine,
  blocks: RoutineBlock[],
  language: string,
): RoutineBlock[] {
  const weights = new Map<string, number>()
  for (const exercise of blocks.flatMap(blockExercises)) {
    const id = exerciseCatalogId(exercise.ref)
    if (id && exercise.target.weightKg !== null && !weights.has(id)) {
      weights.set(id, exercise.target.weightKg)
    }
  }

  return createRoutineFromDefault(library, language).blocks.map((block) =>
    withExercises(block, (exercise) => {
      const id = exerciseCatalogId(exercise.ref)
      const weightKg = id ? weights.get(id) : undefined
      return weightKg === undefined
        ? exercise
        : { ...exercise, target: { ...exercise.target, weightKg } }
    }),
  )
}

/** The equipment the catalog exercises of these blocks need, in the catalog's order. */
export function blocksEquipment(blocks: RoutineBlock[]): EquipmentId[] {
  const needed = new Set<EquipmentId>()
  const add = (catalogId: string | null | undefined) => {
    for (const id of (catalogId ? exerciseCatalogById.get(catalogId)?.equipment : null) ?? []) {
      needed.add(id)
    }
  }

  for (const block of blocks) {
    if (block.kind === 'interval') {
      add(block.catalogId)
    }
    for (const exercise of blockExercises(block)) {
      add(exerciseCatalogId(exercise.ref))
    }
  }

  return equipmentIds.filter((id) => needed.has(id))
}

/** The unsaved blocks of every library routine that has them, by library id. */
export function loadLibraryDrafts(): Map<string, RoutineBlock[]> {
  return new Map(
    [...loadFormDraftsWithPrefix(DRAFT_PREFIX, isLibraryRoutineDraft)].map(([id, draft]) => [
      id,
      draft.blocks,
    ]),
  )
}

export function loadLibraryDraft(libraryId: string): RoutineBlock[] | null {
  return loadFormDraft(`${DRAFT_PREFIX}${libraryId}`, isLibraryRoutineDraft)?.blocks ?? null
}

export function saveLibraryDraft(libraryId: string, blocks: RoutineBlock[]): void {
  saveFormDraft(`${DRAFT_PREFIX}${libraryId}`, { blocks })
}

export function removeLibraryDraft(libraryId: string): void {
  removeFormDraft(`${DRAFT_PREFIX}${libraryId}`)
}

/**
 * The one version of a library routine the user sees and starts. `routines` are the listed ones;
 * a saved copy wins over a draft.
 */
export function libraryVersion(
  library: DefaultRoutine,
  routines: readonly Routine[],
  drafts: ReadonlyMap<string, RoutineBlock[]>,
  language: string,
): LibraryVersion {
  const original = createRoutineFromDefault(library, language)
  const copy = routines.find((routine) => routine.libraryId === library.id)
  if (copy) {
    return {
      kind: 'saved',
      routine: copy,
      changed: blocksChanged(copy.blocks, original.blocks),
    }
  }

  const draft = drafts.get(library.id)
  return draft
    ? { kind: 'draft', routine: { ...original, blocks: draft }, changed: true }
    : { kind: 'original', routine: original, changed: false }
}
