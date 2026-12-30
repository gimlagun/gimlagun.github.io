import {
  assertNever,
  formatRounds,
  normalizeTargets,
  targetForRound,
  workSecondsOf,
} from './blockHelpers'
import { blockPreset, type BlockPreset } from './blockPreset'
import type { Amount, Block, Exercise, Format, Target } from './blockModel'
import { exerciseHasName, exerciseName, exerciseTakesWarmup, resolveSides } from './exerciseRef'
import { formatTimeSpan } from './format'
import { MAX_NOTE_LENGTH, MAX_SECONDS, MAX_SETS, MAX_TARGET_VALUE, MAX_WEIGHT_KG } from './limits'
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

/** The amount of an exercise in a round, where a range that is backwards is flagged. */
export const exerciseAmountId = (
  block: Pick<Block, 'id'>,
  exercise: Pick<Exercise, 'id'>,
  round = 0,
) => `${block.id}-${exercise.id}-target${round > 0 ? `-${round}` : ''}`

/** What a block is called in the editor, by its preset. */
export const blockLegendKeys: Record<BlockPreset, string> = {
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

    const backwards = exercise.targets.findIndex((target) => isRangeBackwards(target.value))
    if (backwards >= 0) {
      // The ladder and the interval ask for their amounts in fields of the block.
      const preset = blockPreset(block)
      return error(
        preset === 'ladder'
          ? `${block.id}-scheme`
          : preset === 'interval'
            ? `${block.id}-work-value`
            : exerciseAmountId(block, exercise, backwards),
        'editor.errorRange',
      )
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
  const first = only ? targetForRound(only, 0) : null
  const rounds = format.kind === 'amrap' ? 0 : format.rounds
  const amountText = ({ metric, value }: Target) =>
    value === null ? t('workout.openTarget') : formatAmount(metric, value)

  const description = ((): string => {
    switch (blockPreset(block)) {
      case 'sets': {
        if (!only || !first) {
          return `${t('editor.rounds')}: ${rounds}`
        }

        // Sets that ask for different amounts are listed: "3 × 8" would be true of one of them.
        const amounts = only.targets.map(amountText)
        if (new Set(amounts).size > 1) {
          return amounts.join(' · ')
        }

        // A hold on the clock has no amount of its own: the clock is its length.
        const amount =
          format.kind === 'timed' && first.metric === 'time' && first.value === null
            ? formatAmount('time', workSecondsOf(format, only))
            : amountText(first)
        const work = `${rounds} × ${amount}`
        return only.targets.length === 1 && first.weightKg !== null
          ? `${work} · ${formatWeight(first.weightKg, unit)} ${unit}`
          : work
      }
      case 'circuit':
      case 'forTime':
        return `${t('editor.rounds')}: ${rounds}`
      case 'interval': {
        if (!first) {
          return `${t('editor.rounds')}: ${rounds}`
        }

        return `${rounds} × ${
          format.kind === 'timed'
            ? formatAmount('time', format.workSeconds)
            : formatAmount(first.metric, first.value)
        }`
      }
      case 'amrap':
        return format.kind === 'amrap' ? formatTimeSpan(format.seconds) : ''
      case 'emom':
        return format.kind === 'every' ? `${format.rounds} × ${formatTimeSpan(format.seconds)}` : ''
      case 'ladder':
        return (only?.targets ?? [])
          .map((target) => formatAmount(target.metric, target.value))
          .join(' · ')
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
    note: exercise.note.trim().slice(0, MAX_NOTE_LENGTH),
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
