import { assertNever, blockExercises, type BlockKind } from './blocks'
import { exerciseHasName, exerciseName } from './exerciseRef'
import { formatTimeSpan } from './format'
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
    perSide: exercise.perSide === true,
    target: {
      ...exercise.target,
      value:
        exercise.target.metric === 'reps'
          ? Math.max(1, exercise.target.value || 1)
          : Math.max(0, exercise.target.value || 0),
    },
  }
}

/** Trims texts and brings numbers into range before saving. */
export function sanitizeBlock(block: RoutineBlock): RoutineBlock {
  if (block.kind === 'sets') {
    return {
      ...block,
      exercise: sanitizeExercise(block.exercise),
      sets: Math.max(1, block.sets || 1),
      restSeconds: Math.max(0, block.restSeconds || 0),
      setDurationSeconds:
        block.setDurationSeconds && block.setDurationSeconds > 0 ? block.setDurationSeconds : null,
    }
  }

  if (block.kind === 'interval') {
    return {
      ...block,
      name: block.name.trim(),
      rounds: Math.max(1, block.rounds || 1),
      work: { metric: block.work.metric, value: Math.max(1, block.work.value || 1) },
      restSeconds: Math.max(0, block.restSeconds || 0),
    }
  }

  if (block.kind === 'amrap') {
    return {
      ...block,
      exercises: block.exercises.map(sanitizeExercise),
      durationSeconds: Math.max(30, block.durationSeconds || 30),
    }
  }

  if (block.kind === 'emom') {
    return {
      ...block,
      exercises: block.exercises.map(sanitizeExercise),
      rounds: Math.max(1, block.rounds || 1),
      everySeconds: Math.max(10, block.everySeconds || 10),
    }
  }

  if (block.kind === 'ladder') {
    return {
      ...block,
      exercises: block.exercises.map(sanitizeExercise),
      scheme: block.scheme.map((value) => Math.max(1, value || 1)),
    }
  }

  if (block.kind === 'forTime') {
    return {
      ...block,
      exercises: block.exercises.map(sanitizeExercise),
      rounds: Math.max(1, block.rounds || 1),
      timeCapSeconds:
        block.timeCapSeconds && block.timeCapSeconds > 0 ? block.timeCapSeconds : null,
    }
  }

  if (block.kind === 'circuit') {
    return {
      ...block,
      exercises: block.exercises.map(sanitizeExercise),
      rounds: Math.max(1, block.rounds || 1),
      restBetweenExercisesSeconds: Math.max(0, block.restBetweenExercisesSeconds || 0),
      restBetweenRoundsSeconds: Math.max(0, block.restBetweenRoundsSeconds || 0),
      roundDurationSeconds:
        block.roundDurationSeconds && block.roundDurationSeconds > 0
          ? block.roundDurationSeconds
          : null,
    }
  }

  return assertNever(block)
}
