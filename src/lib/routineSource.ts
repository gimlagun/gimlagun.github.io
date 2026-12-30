import { equipmentIds, exerciseCatalog, type EquipmentId } from '@/data/exercises'
import { equipmentPresets, type EaseOnArea } from '@/data/planTemplates'
import type { Block, Exercise } from './blockModel'
import { catalogExercise, exerciseCatalogId } from './exerciseRef'
import { blocksEquipment } from './libraryVersion'
import { fixPlanAnswer, type PlanAnswerFix } from './planAnswer'
import { exportRoutine } from './planExport'
import { exerciseFitsOptions } from './planGenerator'
import {
  compilePlanSource,
  defaultExerciseChoices,
  extractJsonObject,
  hasSourceVersion,
  normalizeExerciseQuery,
  validateRoutines,
  type AnyPlanSourceBlock,
  type ExerciseOverride,
  type PlanSource,
  type PlanSourceError,
  type PlanSourceRoutine,
} from './planSource'
import { isRoutinePrompt, withoutRoutineExample } from './routinePrompt'
import type { ExerciseRef, RoutineInput } from './routines'
import { routineEstimate } from './timeEstimate'
import { isRecord } from './validators'

/**
 * The answer of an AI that was asked to change one routine: the routine part of the plan source with
 * a version of its own, `{ routineSourceVersion: 1, name, description?, blocks }`.
 */
export type RoutineAnswerResult =
  | { ok: true; source: PlanSourceRoutine; fixes: PlanAnswerFix[] }
  | { ok: false; errors: PlanSourceError[] }

type RoutineContent = Pick<RoutineInput, 'name' | 'description' | 'blocks'>

const failed = (code: PlanSourceError['code'], path = ''): RoutineAnswerResult => ({
  ok: false,
  errors: [{ code, path }],
})

export function parseRoutineSource(answer: string): RoutineAnswerResult {
  // The prompt holds an example and the routine as it was: neither may pass for the answer.
  const text = withoutRoutineExample(answer)
  if (isRoutinePrompt(text)) {
    return failed('promptPasted')
  }

  const extracted = extractJsonObject(text, 'routineSourceVersion')
  const versioned = hasSourceVersion(extracted, 'routineSourceVersion')
  if (!versioned && (text.includes('planSourceVersion') || isPlanLike(extracted))) {
    return failed('isPlan')
  }

  // An answer without its version still is a routine when it has blocks.
  if (!versioned && !(isRecord(extracted) && Array.isArray(extracted.blocks))) {
    return text.includes('routineSourceVersion') || (extracted === null && text.includes('{'))
      ? failed('incomplete')
      : failed('invalidJson', '$')
  }

  const { value, fixes } = fixPlanAnswer(extracted)
  const errors: PlanSourceError[] = []
  if (isRecord(value) && (value.routineSourceVersion ?? 1) !== 1) {
    errors.push({ code: 'invalidVersion', path: 'routineSourceVersion' })
  }

  const [source] = validateRoutines([value], errors)
  return errors.length > 0 || !source
    ? {
        ok: false,
        errors: errors.map((error) => ({
          ...error,
          path: error.path.replace(/^routines\[0\]\.?/, ''),
        })),
      }
    : { ok: true, source, fixes }
}

function isPlanLike(value: unknown): boolean {
  return isRecord(value) && Array.isArray(value.days) && Array.isArray(value.routines)
}

const asPlan = (blocks: AnyPlanSourceBlock[]): PlanSource => ({
  planSourceVersion: 2,
  name: 'routine',
  timesPerWeek: 1,
  days: [],
  routines: [{ name: 'routine', blocks }],
})

function build(
  blocks: AnyPlanSourceBlock[],
  exerciseOverrides: Record<string, ExerciseOverride> = {},
): Block[] {
  const compiled = compilePlanSource(asPlan(blocks), {
    catalog: exerciseCatalog,
    existingRoutines: [],
    exerciseOverrides,
  })
  return compiled.routines[0]?.blocks ?? []
}

const content = (value: unknown): string =>
  JSON.stringify(value, (key, entry: unknown) => (key === 'id' ? undefined : entry))

/** A block as it comes back when an AI repeats it, or null when the format cannot hold it. */
function repeated(block: Block): string | null {
  const { value } = fixPlanAnswer(exportRoutine({ name: 'x', description: '', blocks: [block] }))
  const errors: PlanSourceError[] = []
  const [routine] = validateRoutines([value], errors)
  return routine && errors.length === 0 ? content(build(routine.blocks)[0]) : null
}

export type CompiledRoutineAnswer = {
  routine: RoutineContent
  /** What each name that the catalog does not settle stands for, for the review. */
  choices: Record<string, ExerciseOverride>
}

/**
 * The answer as a routine. The blocks it repeats are the original ones, with all their details, and
 * the user's own exercises keep their description wherever they end up.
 */
export function compileRoutineSource(
  source: PlanSourceRoutine,
  original: RoutineContent,
  overrides: Record<string, ExerciseOverride> = {},
): CompiledRoutineAnswer {
  const left = original.blocks.map((block) => ({ block, key: repeated(block) }))
  const kept = source.blocks.map((block) => {
    const key = content(build([block])[0])
    const index = left.findIndex((entry) => entry.key === key)
    return index === -1 ? null : (left.splice(index, 1)[0]?.block ?? null)
  })

  const ownRefs = new Map<string, ExerciseRef>(
    original.blocks.flatMap((block) =>
      block.exercises.flatMap(({ ref }) =>
        ref.source === 'custom' ? [[normalizeExerciseQuery(ref.name), ref] as const] : [],
      ),
    ),
  )
  const isOwn = (query: string) => ownRefs.has(normalizeExerciseQuery(query))

  const changed = source.blocks.filter((_, index) => kept[index] === null)
  const names = Object.entries(defaultExerciseChoices(asPlan(changed), exerciseCatalog))
  const choices = Object.fromEntries(
    names
      .filter(([query]) => !isOwn(query))
      .map(([query, choice]) => [query, overrides[query] ?? choice]),
  )
  const own = Object.fromEntries(
    changed
      .flatMap((block) =>
        'format' in block ? block.exercises.map(({ exercise }) => exercise) : [],
      )
      .filter(isOwn)
      .map((query): [string, ExerciseOverride] => [query, 'free']),
  )

  const built = build(changed, { ...choices, ...own }).map((block) => ({
    ...block,
    exercises: block.exercises.map((exercise) =>
      exercise.ref.source === 'custom'
        ? {
            ...exercise,
            ref: ownRefs.get(normalizeExerciseQuery(exercise.ref.name)) ?? exercise.ref,
          }
        : exercise,
    ),
  }))

  return {
    routine: {
      name: source.name,
      description: source.description?.trim() ?? '',
      blocks: kept.flatMap((block) => block ?? built.shift() ?? []),
    },
    choices,
  }
}

const identity = ({ ref }: Pick<Exercise, 'ref'>): string =>
  exerciseCatalogId(ref) ?? normalizeExerciseQuery(ref.name ?? '')

export type RoutineChanges = {
  added: ExerciseRef[]
  removed: ExerciseRef[]
  /** Still there, with other sets, amounts, loads or kind of block. */
  changed: ExerciseRef[]
  /** Nothing of the above, and yet not the same blocks: their order, grouping or times. */
  onlyBlocks: boolean
}

type Appearance = { id: string; ref: ExerciseRef; work: string }

/** Rests and windows are left out: they follow from what else is in the block. */
function appearances(blocks: readonly Block[]): Appearance[] {
  return blocks.flatMap(({ format, repeat, exercises }) =>
    exercises.map((exercise) => ({
      id: identity(exercise),
      ref: exercise.ref,
      work: content([
        format.kind,
        'rounds' in format ? format.rounds : null,
        format.kind === 'timed' ? (exercise.workSeconds ?? format.workSeconds) : null,
        format.kind === 'amrap' ? format.seconds : null,
        repeat.times,
        exercise.targets,
        exercise.warmup,
        exercise.note,
      ]),
    })),
  )
}

/** What the app sees that changed, whatever the AI says about it. */
export function routineChanges(before: readonly Block[], after: readonly Block[]): RoutineChanges {
  const old = appearances(before)
  // Equal ones first, so that the exercise that did change is the one left.
  const rest = appearances(after).filter((item) => {
    const index = old.findIndex(({ id, work }) => id === item.id && work === item.work)
    if (index !== -1) {
      old.splice(index, 1)
    }
    return index === -1
  })

  const added: ExerciseRef[] = []
  const changed: ExerciseRef[] = []
  for (const item of rest) {
    const index = old.findIndex(({ id }) => id === item.id)
    if (index === -1) {
      added.push(item.ref)
    } else {
      old.splice(index, 1)
      changed.push(item.ref)
    }
  }

  const removed = old.map(({ ref }) => ref)
  return {
    added,
    removed,
    changed,
    onlyBlocks:
      added.length + removed.length + changed.length === 0 && content(before) !== content(after),
  }
}

export type RoutineChecks = {
  /** The estimate in seconds, when it is well over what was asked for. */
  tooLong: number | null
  /** Needed and not in the user's list. */
  equipment: EquipmentId[]
  /** Exercises that load an area to go easy on. */
  sore: ExerciseRef[]
  /** Exercises with a weight that the routine did not have for them. */
  newWeights: ExerciseRef[]
}

const LONG_SHARE = 1.2

/** What the user should know before saving. None of it blocks. */
export function checkRoutine(
  blocks: Block[],
  original: readonly Block[],
  answers: { sessionMinutes: number; equipment: EquipmentId[]; easeOn: EaseOnArea[] },
): RoutineChecks {
  const seconds = routineEstimate(blocks)
  const exercises = blocks.flatMap((block) => block.exercises)
  const weightsOf = (exercise: Exercise) =>
    [...exercise.targets, ...exercise.warmup].flatMap(({ weightKg }) => weightKg || [])
  const known = new Map<string, Set<number>>()
  for (const exercise of original.flatMap((block) => block.exercises)) {
    const id = identity(exercise)
    known.set(id, new Set([...(known.get(id) ?? []), ...weightsOf(exercise)]))
  }
  const refsOf = (matches: (exercise: Exercise) => boolean) => [
    ...new Map(
      exercises
        .filter(matches)
        .map((exercise): [string, ExerciseRef] => [identity(exercise), exercise.ref]),
    ).values(),
  ]

  return {
    tooLong: seconds > answers.sessionMinutes * 60 * LONG_SHARE ? seconds : null,
    equipment: blocksEquipment(blocks).filter(
      (id) => !answers.equipment.includes(id) && !equipmentPresets.none.includes(id),
    ),
    sore: refsOf(({ ref }) => {
      const entry = catalogExercise(ref)
      return (
        entry !== undefined &&
        !exerciseFitsOptions(entry, {
          goal: 'fitness',
          sport: null,
          timesPerWeek: 1,
          sessionMinutes: answers.sessionMinutes,
          // Only the areas count here: the level is the user's business.
          experience: 'advanced',
          equipment: [...equipmentIds],
          easeOn: answers.easeOn,
        })
      )
    }),
    newWeights: refsOf((exercise) =>
      weightsOf(exercise).some((weight) => !known.get(identity(exercise))?.has(weight)),
    ),
  }
}
