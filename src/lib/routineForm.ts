import { assertNever, formatRounds, normalizeTargets, targetForRound } from './blockHelpers'
import type { Amount, Block, Exercise, Format, FormatKind, Target } from './blockModel'
import { exerciseHasName, exerciseName, exerciseTakesWarmup, resolveSides } from './exerciseRef'
import { formatTimeSpan } from './format'
import { MAX_SECONDS, MAX_SETS, MAX_TARGET_VALUE, MAX_WEIGHT_KG } from './limits'
import { formatAmount } from './metrics'
import { formatWeight, type WeightUnit } from './units'

export const ROUTINE_NAME_ID = 'routine-name'
export const ADD_BLOCK_ID = 'add-block'

/** Most seconds to get into position a block or a routine may ask for. */
const MAX_READY_SECONDS = 120

/** Ids of the editor controls, shared by the fields and by whatever moves focus to them. */
export const blockToggleId = (blockId: string) => `${blockId}-toggle`
export const blockPanelId = (blockId: string) => `${blockId}-panel`
export const addExerciseId = (blockId: string) => `${blockId}-add-exercise`
export const exerciseNameId = (block: Pick<Block, 'id'>, exercise: Pick<Exercise, 'id'>) =>
  `${block.id}-${exercise.id}-name`
/** The first amount of an exercise, where its targets are written. */
export const exerciseTargetsId = (block: Pick<Block, 'id'>, exercise: Pick<Exercise, 'id'>) =>
  `${block.id}-${exercise.id}-targets`

/** What a block is called in the editor, by the way its work ends. */
export const blockLegendKeys: Record<FormatKind, string> = {
  untilDone: 'editor.exerciseLegend',
  timed: 'editor.intervalLegend',
  every: 'editor.emomLegend',
  amrap: 'editor.amrapLegend',
  forTime: 'editor.forTimeLegend',
}

/** The first thing to fix before saving, and the control that fixes it. */
export type EditorError = { fieldId: string; blockId: string | null; messageKey: string }

/** Whether the targets are one, or one for every round. */
function targetsFit(block: Block, exercise: Exercise): boolean {
  const rounds = formatRounds(block.format)
  const count = exercise.targets.length
  return count === 1 || (rounds !== null && count === rounds)
}

function isRangeBackwards(amount: Amount): boolean {
  return (
    amount !== null && typeof amount === 'object' && amount.max !== null && amount.max < amount.min
  )
}

function blockError(block: Block, language: string, seen: Set<string>): EditorError | null {
  const error = (fieldId: string, messageKey: string) => ({
    fieldId,
    blockId: block.id,
    messageKey,
  })

  if (block.exercises.length === 0) {
    return error(addExerciseId(block.id), 'editor.errorExercises')
  }

  for (const exercise of block.exercises) {
    if (!exerciseHasName(exercise.ref, language)) {
      return error(exerciseNameId(block, exercise), 'editor.errorExerciseName')
    }

    if (seen.has(exercise.id)) {
      return error(exerciseNameId(block, exercise), 'editor.errorExerciseId')
    }
    seen.add(exercise.id)

    if (!targetsFit(block, exercise)) {
      return error(exerciseTargetsId(block, exercise), 'editor.errorTargets')
    }

    if (exercise.targets.some((target) => isRangeBackwards(target.value))) {
      return error(exerciseTargetsId(block, exercise), 'editor.errorRange')
    }
  }

  return null
}

/** First problem in reading order, or null when the routine can be saved. */
export function routineFormError(
  form: { name: string; blocks: Block[] },
  language: string,
): EditorError | null {
  if (!form.name.trim()) {
    return { fieldId: ROUTINE_NAME_ID, blockId: null, messageKey: 'editor.errorName' }
  }

  if (form.blocks.length === 0) {
    return { fieldId: ADD_BLOCK_ID, blockId: null, messageKey: 'editor.errorExercises' }
  }

  // The workout keeps the sets of an exercise by its id, so no two may share one.
  const seen = new Set<string>()
  for (const block of form.blocks) {
    const error = blockError(block, language, seen)
    if (error) {
      return error
    }
  }

  return null
}

/** What a block is called in the editor: its exercises. */
export function blockTitle(block: Block, language: string): string {
  return block.exercises
    .map((exercise) => exerciseName(exercise.ref, language).trim())
    .filter(Boolean)
    .join(', ')
}

/** The prescription of a block in a few characters, such as "3 × 5 · 60 kg". */
export function blockPrescription(
  block: Block,
  unit: WeightUnit,
  t: (key: string) => string,
): string {
  const { format } = block
  const [only] = block.exercises
  const single = block.exercises.length === 1 && only ? only : null
  const first = single ? targetForRound(single, 0) : null

  const description = ((): string => {
    switch (format.kind) {
      case 'untilDone': {
        if (!first || single?.targets.length !== 1) {
          return `${t('editor.rounds')}: ${format.rounds}`
        }

        const work = `${format.rounds} × ${formatAmount(first.metric, first.value)}`
        return first.weightKg === null
          ? work
          : `${work} · ${formatWeight(first.weightKg, unit)} ${unit}`
      }
      case 'timed':
        return `${format.rounds} × ${formatTimeSpan(format.workSeconds)}`
      case 'every':
        return `${format.rounds} × ${formatTimeSpan(format.seconds)}`
      case 'amrap':
        return formatTimeSpan(format.seconds)
      case 'forTime':
        return `${t('editor.rounds')}: ${format.rounds}`
      default:
        return assertNever(format)
    }
  })()

  return block.repeat.times > 1 ? `${block.repeat.times} × (${description})` : description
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

/** An amount within range: ranges keep `min <= max`, and `max: null` stays open. */
function amount(value: Amount, min: number): Amount {
  if (value === null || typeof value === 'number') {
    return value === null ? null : whole(value, min, MAX_TARGET_VALUE)
  }

  const bottom = whole(value.min, min, MAX_TARGET_VALUE)
  const top = value.max === null ? null : whole(value.max, bottom, MAX_TARGET_VALUE, bottom)
  return { min: bottom, max: top }
}

function sanitizeTarget(target: Target): Target {
  return {
    metric: target.metric,
    value: amount(target.value, target.metric === 'reps' ? 1 : 0),
    weightKg: weight(target.weightKg),
    rpe:
      typeof target.rpe === 'number' && Number.isFinite(target.rpe)
        ? Math.min(10, Math.max(1, Math.round(target.rpe)))
        : null,
  }
}

function sanitizeExercise(exercise: Exercise, format: Format): Exercise {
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
    sides: resolveSides(exercise),
    note: exercise.note.trim(),
    warmup: exerciseTakesWarmup(exercise.ref)
      ? exercise.warmup.slice(0, MAX_SETS).map((set) => ({
          value: whole(set.value, 0, MAX_TARGET_VALUE),
          weightKg: weight(set.weightKg),
        }))
      : [],
    targets: exercise.targets.map(sanitizeTarget),
    workSeconds: format.kind === 'timed' ? wholeOrNull(exercise.workSeconds, MAX_SECONDS) : null,
  }
}

function sanitizeFormat(format: Format): Format {
  switch (format.kind) {
    case 'untilDone':
      return {
        kind: 'untilDone',
        rounds: whole(format.rounds, 1, MAX_SETS),
        restBetweenExercises: whole(format.restBetweenExercises, 0, MAX_SECONDS),
        restBetweenRounds: whole(format.restBetweenRounds, 0, MAX_SECONDS),
      }
    case 'timed':
      return {
        kind: 'timed',
        rounds: whole(format.rounds, 1, MAX_SETS),
        workSeconds: whole(format.workSeconds, 1, MAX_SECONDS),
        restSeconds: whole(format.restSeconds, 0, MAX_SECONDS),
        restBetweenRounds:
          format.restBetweenRounds === null
            ? null
            : whole(format.restBetweenRounds, 0, MAX_SECONDS),
      }
    case 'every':
      return {
        kind: 'every',
        rounds: whole(format.rounds, 1, MAX_SETS),
        seconds: whole(format.seconds, 10, MAX_SECONDS),
        per: format.per === 'exercise' ? 'exercise' : 'round',
        restBetweenRounds: whole(format.restBetweenRounds, 0, MAX_SECONDS),
      }
    case 'amrap':
      return { kind: 'amrap', seconds: whole(format.seconds, 30, MAX_SECONDS) }
    case 'forTime':
      return {
        kind: 'forTime',
        rounds: whole(format.rounds, 1, MAX_SETS),
        capSeconds: wholeOrNull(format.capSeconds, MAX_SECONDS),
      }
    default:
      return assertNever(format)
  }
}

/** Trims texts and brings numbers into range before saving. */
export function sanitizeBlock(block: Block): Block {
  const format = sanitizeFormat(block.format)
  const rounds = formatRounds(format) ?? 1
  return {
    ...block,
    format,
    exercises: block.exercises.map((exercise) =>
      normalizeTargets(sanitizeExercise(exercise, format), rounds),
    ),
    repeat: {
      times: whole(block.repeat.times, 1, MAX_SETS),
      restSeconds: whole(block.repeat.restSeconds, 0, MAX_SECONDS),
    },
    readySeconds:
      block.readySeconds === null ? null : whole(block.readySeconds, 0, MAX_READY_SECONDS),
  }
}
