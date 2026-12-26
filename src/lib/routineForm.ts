import { assertNever, blockExercises, type BlockKind } from './blocks'
import { exerciseHasName, exerciseName, exercisePerSide, exerciseTakesWarmup } from './exerciseRef'
import { formatTimeSpan } from './format'
import { MAX_SECONDS, MAX_SETS, MAX_TARGET_VALUE, MAX_WEIGHT_KG } from './limits'
import { formatMetricValue } from './metrics'
import type { Exercise, RoutineBlock } from './routines'
import { formatWeight, type WeightUnit } from './units'

export const ROUTINE_NAME_ID = 'routine-name'
export const ADD_BLOCK_ID = 'add-block'

/** Ids of the editor controls, shared by the fields and by whatever moves focus to them. */
export const blockToggleId = (blockId: string) => `${blockId}-toggle`
export const blockPanelId = (blockId: string) => `${blockId}-panel`
export const addExerciseId = (blockId: string) => `${blockId}-add-exercise`
export const intervalNameId = (blockId: string) => `${blockId}-name`
export const schemeId = (blockId: string) => `${blockId}-scheme`

export function exerciseNameId(block: Pick<RoutineBlock, 'id' | 'kind'>, exercise: Exercise) {
  return block.kind === 'sets' ? `${block.id}-exercise-name` : `${block.id}-${exercise.id}-name`
}

export const blockLegendKeys: Record<BlockKind, string> = {
  sets: 'editor.exerciseLegend',
  circuit: 'editor.circuitLegend',
  interval: 'editor.intervalLegend',
  amrap: 'editor.amrapLegend',
  emom: 'editor.emomLegend',
  ladder: 'editor.ladderLegend',
  forTime: 'editor.forTimeLegend',
}

/** The first thing to fix before saving, and the control that fixes it. */
export type EditorError = { fieldId: string; blockId: string | null; messageKey: string }

function blockError(block: RoutineBlock, language: string): EditorError | null {
  const error = (fieldId: string, messageKey: string) => ({
    fieldId,
    blockId: block.id,
    messageKey,
  })

  if (block.kind === 'interval') {
    return block.name.trim() ? null : error(intervalNameId(block.id), 'editor.errorIntervalName')
  }

  if (block.kind === 'ladder' && block.scheme.length === 0) {
    return error(schemeId(block.id), 'editor.errorScheme')
  }

  const exercises = blockExercises(block)
  if (exercises.length === 0) {
    return error(addExerciseId(block.id), 'editor.errorExercises')
  }

  const unnamed = exercises.find((exercise) => !exerciseHasName(exercise.ref, language))
  return unnamed ? error(exerciseNameId(block, unnamed), 'editor.errorExerciseName') : null
}

/** First problem in reading order, or null when the routine can be saved. */
export function routineFormError(
  form: { name: string; blocks: RoutineBlock[] },
  language: string,
): EditorError | null {
  if (!form.name.trim()) {
    return { fieldId: ROUTINE_NAME_ID, blockId: null, messageKey: 'editor.errorName' }
  }

  if (form.blocks.length === 0) {
    return { fieldId: ADD_BLOCK_ID, blockId: null, messageKey: 'editor.errorExercises' }
  }

  for (const block of form.blocks) {
    const error = blockError(block, language)
    if (error) {
      return error
    }
  }

  return null
}

/** What a block is called in the editor: its exercises, or the interval's name. */
export function blockTitle(block: RoutineBlock, language: string): string {
  return block.kind === 'interval'
    ? block.name.trim()
    : blockExercises(block)
        .map((exercise) => exerciseName(exercise.ref, language).trim())
        .filter(Boolean)
        .join(', ')
}

/** The prescription of a block in a few characters, such as "3 × 5 · 60 kg". */
export function blockPrescription(
  block: RoutineBlock,
  unit: WeightUnit,
  t: (key: string) => string,
): string {
  switch (block.kind) {
    case 'sets': {
      const { metric, value, weightKg } = block.exercise.target
      const work = `${block.sets} × ${formatMetricValue(metric, value)}`
      return weightKg === null ? work : `${work} · ${formatWeight(weightKg, unit)} ${unit}`
    }
    case 'circuit':
    case 'forTime':
      return `${t('editor.rounds')}: ${block.rounds}`
    case 'interval':
      return `${block.rounds} × ${formatMetricValue(block.work.metric, block.work.value)}`
    case 'amrap':
      return formatTimeSpan(block.durationSeconds)
    case 'emom':
      return `${block.rounds} × ${formatTimeSpan(block.everySeconds)}`
    case 'ladder':
      return block.scheme.join(' · ')
    default:
      return assertNever(block)
  }
}

/** A finite number as a whole number within [min, max]; anything else becomes `fallback`. */
function whole(value: number | null | undefined, min: number, max: number, fallback = min): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.round(value)))
    : fallback
}

/** Like `whole`, but an empty, zero or invalid value stays null (an optional field). */
function wholeOrNull(value: number | null | undefined, max: number): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? whole(value, 1, max)
    : null
}

/** A weight in kilograms within range; decimals are kept. */
function weight(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(MAX_WEIGHT_KG, Math.max(0, value))
    : null
}

function sanitizeExercise(exercise: Exercise): Exercise {
  const ref =
    exercise.ref.source === 'catalog'
      ? { ...exercise.ref, name: exercise.ref.name?.trim() || null }
      : {
          ...exercise.ref,
          name: exercise.ref.name.trim(),
          description: exercise.ref.description.trim(),
        }

  return {
    ...exercise,
    ref,
    perSide: exercisePerSide(exercise),
    target: {
      ...exercise.target,
      value: whole(
        exercise.target.value,
        exercise.target.metric === 'reps' ? 1 : 0,
        MAX_TARGET_VALUE,
      ),
      weightKg: weight(exercise.target.weightKg),
    },
  }
}

/** Trims texts and brings numbers into range before saving. */
export function sanitizeBlock(block: RoutineBlock): RoutineBlock {
  if (block.kind === 'sets') {
    return {
      ...block,
      exercise: sanitizeExercise(block.exercise),
      sets: whole(block.sets, 1, MAX_SETS),
      restSeconds: whole(block.restSeconds, 0, MAX_SECONDS),
      setDurationSeconds: wholeOrNull(block.setDurationSeconds, MAX_SECONDS),
      warmup: exerciseTakesWarmup(block.exercise.ref)
        ? block.warmup.slice(0, MAX_SETS).map((set) => ({
            value: whole(set.value, 0, MAX_TARGET_VALUE),
            weightKg: weight(set.weightKg),
          }))
        : [],
    }
  }

  if (block.kind === 'interval') {
    return {
      ...block,
      name: block.name.trim(),
      rounds: whole(block.rounds, 1, MAX_SETS),
      work: { metric: block.work.metric, value: whole(block.work.value, 1, MAX_TARGET_VALUE) },
      restSeconds: whole(block.restSeconds, 0, MAX_SECONDS),
    }
  }

  if (block.kind === 'amrap') {
    return {
      ...block,
      exercises: block.exercises.map(sanitizeExercise),
      durationSeconds: whole(block.durationSeconds, 30, MAX_SECONDS),
    }
  }

  if (block.kind === 'emom') {
    return {
      ...block,
      exercises: block.exercises.map(sanitizeExercise),
      rounds: whole(block.rounds, 1, MAX_SETS),
      everySeconds: whole(block.everySeconds, 10, MAX_SECONDS),
    }
  }

  if (block.kind === 'ladder') {
    return {
      ...block,
      exercises: block.exercises.map(sanitizeExercise),
      scheme: block.scheme.slice(0, MAX_SETS).map((step) => whole(step, 1, MAX_TARGET_VALUE)),
    }
  }

  if (block.kind === 'forTime') {
    return {
      ...block,
      exercises: block.exercises.map(sanitizeExercise),
      rounds: whole(block.rounds, 1, MAX_SETS),
      timeCapSeconds: wholeOrNull(block.timeCapSeconds, MAX_SECONDS),
    }
  }

  if (block.kind === 'circuit') {
    return {
      ...block,
      exercises: block.exercises.map(sanitizeExercise),
      rounds: whole(block.rounds, 1, MAX_SETS),
      restBetweenExercisesSeconds: whole(block.restBetweenExercisesSeconds, 0, MAX_SECONDS),
      restBetweenRoundsSeconds: whole(block.restBetweenRoundsSeconds, 0, MAX_SECONDS),
      roundDurationSeconds: wholeOrNull(block.roundDurationSeconds, MAX_SECONDS),
    }
  }

  return assertNever(block)
}
