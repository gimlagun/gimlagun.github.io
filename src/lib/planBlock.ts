import type { CatalogExercise } from '@/data/exercises'
import { roundSeconds, windowSeconds } from '@/data/defaultRoutines/build'
import {
  amountTop,
  createBlock,
  createExercise,
  createTarget,
  formatKinds,
  formatRounds,
  normalizeTargets,
  targetForRound,
} from './blockHelpers'
import type { Amount, Block, Exercise, Format, FormatKind, Target } from './blockModel'
import {
  exerciseCatalogId,
  exerciseName,
  exerciseTakesWarmup,
  namedCatalogRef,
  resolveSides,
} from './exerciseRef'
import { MAX_NOTE_LENGTH, MAX_SECONDS, MAX_SETS, MAX_TARGET_VALUE, MAX_WEIGHT_KG } from './limits'
import type { PlanSourceCue, PlanSourceError, PlanSourceWarmupSet } from './planSource'
import { customExerciseRef, type Metric } from './routines'
import { exerciseSeconds } from './timeAmounts'
import { isReadySeconds, isRecord } from './validators'

/**
 * The blocks of version 2 of the plan source: the model's own blocks (`blockModel.ts`) with short
 * names for an AI to write. The format is the model's, amounts are written as a coach does, and a
 * list gives one value per round.
 */

/** 8, or one of the texts "8-10", "8+" and "max". */
export type AmountText = number | string

type PerRound<T> = T | T[]

export type PlanBlockExercise = {
  /** Catalog id or name; free text is kept but flagged. */
  exercise: string
  /** A name of its own for a catalog exercise. */
  name?: string
  /** Free text done one side at a time: the catalog knows its own. */
  perSide?: true
  reps?: PerRound<AmountText>
  seconds?: PerRound<AmountText>
  meters?: PerRound<AmountText>
  calories?: PerRound<AmountText>
  weightKg?: number | (number | null)[]
  rpe?: number | (number | null)[]
  note?: string
  warmup?: PlanSourceWarmupSet[]
  /** Only in `timed`: its own work time. */
  workSeconds?: number
}

type PlanBlockFormat =
  | {
      format: 'untilDone'
      rounds: number
      restBetweenExercisesSeconds?: number
      restBetweenRoundsSeconds?: number
    }
  | {
      format: 'timed'
      rounds: number
      workSeconds: number
      restSeconds?: number
      restBetweenRoundsSeconds?: number
    }
  | {
      format: 'every'
      rounds: number
      /** The window. Without it, the app makes one with room for the work and `restSeconds`. */
      everySeconds?: number
      restSeconds?: number
      per?: 'round' | 'exercise'
      restBetweenRoundsSeconds?: number
    }
  | { format: 'amrap'; durationSeconds: number }
  | { format: 'forTime'; rounds: number; timeCapSeconds?: number }

export type PlanFormatBlock = PlanBlockFormat & {
  exercises: PlanBlockExercise[]
  repeat?: { times: number; restSeconds?: number }
  readySeconds?: number
}

const METRIC_FIELDS = {
  reps: 'reps',
  time: 'seconds',
  distance: 'meters',
  calories: 'calories',
} as const satisfies Record<Metric, keyof PlanBlockExercise>

const METRICS = Object.keys(METRIC_FIELDS) as Metric[]

/** Rest between the rounds of `untilDone` when the source gives none. */
export const DEFAULT_REST_SECONDS = 90

export function isPositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

export function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

export function isPositiveInteger(value: unknown): value is number {
  return isPositiveNumber(value) && Number.isInteger(value)
}

/** The effort and the note, when they make sense: neither is worth refusing a plan for. */
export function readCue({ rpe, note }: Record<string, unknown>): PlanSourceCue {
  const text = typeof note === 'string' ? note.trim().slice(0, MAX_NOTE_LENGTH) : ''
  return {
    ...(isEffort(rpe) ? { rpe: Math.round(rpe) } : {}),
    ...(text ? { note: text } : {}),
  }
}

const isEffort = (value: unknown): value is number =>
  typeof value === 'number' && value >= 1 && value <= 10

export function validateWarmup(
  value: unknown,
  path: string,
  errors: PlanSourceError[],
): PlanSourceWarmupSet[] {
  if (!Array.isArray(value) || value.length > MAX_SETS) {
    errors.push({ code: 'invalidField', path })
    return []
  }

  return value.flatMap((set: unknown, index) => {
    if (!isRecord(set)) {
      errors.push({ code: 'invalidField', path: `${path}[${index}]` })
      return []
    }

    const { reps, weightKg } = set
    if (!isNonNegativeNumber(reps) || reps > MAX_TARGET_VALUE) {
      errors.push({ code: 'invalidField', path: `${path}[${index}].reps` })
      return []
    }
    if (weightKg !== undefined && (!isNonNegativeNumber(weightKg) || weightKg > MAX_WEIGHT_KG)) {
      errors.push({ code: 'invalidField', path: `${path}[${index}].weightKg` })
      return []
    }

    return { reps, weightKg }
  })
}

const AMOUNT_TEXT = /^(\d+(?:\.\d+)?)(?:-(\d+(?:\.\d+)?)|\+)$/

/** The amount a text stands for, or undefined when it is none. */
function readAmount(value: unknown, max: number): Amount | undefined {
  if (typeof value === 'number') {
    return isPositiveNumber(value) && value <= max ? value : undefined
  }
  if (value === 'max') {
    return null
  }

  const match = typeof value === 'string' ? AMOUNT_TEXT.exec(value) : null
  if (!match) {
    return undefined
  }

  const low = Number(match[1])
  const high = match[2] === undefined ? null : Number(match[2])
  return low > 0 && low <= max && (high === null || (high >= low && high <= max))
    ? { min: low, max: high }
    : undefined
}

function writeAmount(value: Amount): AmountText {
  if (value === null) {
    return 'max'
  }
  if (typeof value === 'number') {
    return value
  }
  return value.max === null ? `${value.min}+` : `${value.min}-${value.max}`
}

const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : [value])

/** How many rounds the lists of the exercises are written for: the longest one. */
function listedRounds(exercises: unknown): number {
  const lengths = (Array.isArray(exercises) ? exercises : []).flatMap((exercise: unknown) =>
    isRecord(exercise)
      ? [...Object.values(METRIC_FIELDS), 'weightKg', 'rpe'].map(
          (field) => listOf(exercise[field]).length,
        )
      : [],
  )
  return Math.max(1, ...lengths)
}

function validateExercise(
  value: unknown,
  path: string,
  { format, rounds }: { format: FormatKind; rounds: number },
  errors: PlanSourceError[],
): PlanBlockExercise | null {
  if (!isRecord(value)) {
    errors.push({ code: 'invalidField', path })
    return null
  }

  const errorCount = errors.length
  const text = (field: unknown) => (typeof field === 'string' ? field.trim() : '')
  // An activity may come only with its name, as the intervals of version 1 did.
  const exercise = text(value.exercise) || text(value.name)
  if (!exercise) {
    errors.push({ code: 'missingField', path: `${path}.exercise` })
    return null
  }

  const fields = METRICS.map((metric) => METRIC_FIELDS[metric])
  const present = fields.filter((field) => value[field] !== undefined)
  if (present.length > 1) {
    errors.push({ code: 'conflictingMetric', path, detail: present.join(', ') })
    return null
  }

  for (const field of [...present, 'weightKg', 'rpe']) {
    const { length } = listOf(value[field])
    if (length !== 1 && length !== rounds) {
      errors.push({
        code: 'invalidField',
        path: `${path}.${field}`,
        detail:
          format === 'amrap'
            ? 'an amrap takes one value, not a list'
            : `${length} values for ${rounds} rounds`,
      })
    }
  }

  const [field] = present
  if (field) {
    const max = field === 'seconds' ? MAX_SECONDS : MAX_TARGET_VALUE
    const amounts = listOf(value[field])
    if (!amounts.every((amount) => readAmount(amount, max) !== undefined)) {
      errors.push({ code: 'invalidField', path: `${path}.${field}` })
    } else if (format === 'timed' && field === 'seconds' && amounts.length > 1) {
      errors.push({
        code: 'invalidField',
        path: `${path}.seconds`,
        detail: 'in timed the work time is the same in every round',
      })
    }
  }

  const { weightKg, workSeconds } = value
  const weights = Array.isArray(weightKg)
    ? weightKg.filter((weight) => weight !== null)
    : weightKg === undefined
      ? []
      : [weightKg]
  if (!weights.every((weight) => isNonNegativeNumber(weight) && weight <= MAX_WEIGHT_KG)) {
    errors.push({ code: 'invalidField', path: `${path}.weightKg` })
  }

  if (workSeconds !== undefined && (!isPositiveNumber(workSeconds) || workSeconds > MAX_SECONDS)) {
    errors.push({ code: 'invalidField', path: `${path}.workSeconds` })
  }

  const warmup =
    value.warmup === undefined ? [] : validateWarmup(value.warmup, `${path}.warmup`, errors)

  if (errors.length > errorCount) {
    return null
  }

  const name = text(value.name)
  const efforts = Array.isArray(value.rpe)
    ? value.rpe.map((rpe: unknown) => (isEffort(rpe) ? Math.round(rpe) : null))
    : null
  return {
    exercise,
    ...(name && name !== exercise ? { name } : {}),
    ...(value.perSide === true ? { perSide: true } : {}),
    ...(field ? { [field]: value[field] } : {}),
    ...(weights.length > 0 ? { weightKg: weightKg as PlanBlockExercise['weightKg'] } : {}),
    ...readCue(value),
    ...(efforts?.some((rpe) => rpe !== null) ? { rpe: efforts } : {}),
    ...(warmup.length > 0 ? { warmup } : {}),
    ...(format === 'timed' && workSeconds !== undefined
      ? { workSeconds: workSeconds as number }
      : {}),
  }
}

/** The number fields of each format: what they must hold, and whether they can be left out. */
const FORMAT_FIELDS: Record<FormatKind, Record<string, 'work' | 'rest' | 'optionalWork'>> = {
  untilDone: { restBetweenExercisesSeconds: 'rest', restBetweenRoundsSeconds: 'rest' },
  timed: { workSeconds: 'work', restSeconds: 'rest', restBetweenRoundsSeconds: 'rest' },
  every: { everySeconds: 'optionalWork', restSeconds: 'rest', restBetweenRoundsSeconds: 'rest' },
  amrap: { durationSeconds: 'work' },
  forTime: { timeCapSeconds: 'optionalWork' },
}

/** A block of version 2, checked, with its fields always in the same order. */
export function validateFormatBlock(
  value: Record<string, unknown>,
  path: string,
  errors: PlanSourceError[],
): PlanFormatBlock | null {
  const errorCount = errors.length
  const format = formatKinds.find((kind) => kind === value.format)
  if (!format) {
    errors.push({
      code: 'invalidField',
      path: `${path}.format`,
      detail: `use one of ${formatKinds.join(', ')}`,
    })
    return null
  }

  const result: Record<string, unknown> = { format }

  // A list says how many rounds there are when nothing else does.
  const listed = listedRounds(value.exercises)
  const rounds = format === 'amrap' ? 1 : (value.rounds ?? (listed > 1 ? listed : undefined))
  if (!isPositiveInteger(rounds) || rounds > MAX_SETS) {
    errors.push({ code: 'invalidField', path: `${path}.rounds` })
  } else if (format !== 'amrap') {
    result.rounds = rounds
  }

  for (const [field, use] of Object.entries(FORMAT_FIELDS[format])) {
    const seconds = value[field]
    if (seconds === undefined && use !== 'work') {
      continue
    }

    const fits = use === 'rest' ? isNonNegativeNumber(seconds) : isPositiveNumber(seconds)
    if (!fits || (seconds as number) > MAX_SECONDS) {
      errors.push({ code: 'invalidField', path: `${path}.${field}` })
      continue
    }
    result[field] = Math.max(use === 'rest' ? 0 : 1, Math.round(seconds as number))
  }

  if (format === 'every') {
    if (value.everySeconds === undefined && value.restSeconds === undefined) {
      errors.push({
        code: 'missingField',
        path: `${path}.everySeconds`,
        detail: 'give everySeconds or restSeconds',
      })
    }
    if (value.per !== undefined && value.per !== 'round' && value.per !== 'exercise') {
      errors.push({ code: 'invalidField', path: `${path}.per`, detail: 'use round or exercise' })
    }
    if (value.per === 'exercise') {
      result.per = 'exercise'
    }
  }

  if (!Array.isArray(value.exercises) || value.exercises.length === 0) {
    errors.push({ code: 'missingField', path: `${path}.exercises` })
  } else if (isPositiveInteger(rounds)) {
    result.exercises = value.exercises.map((exercise: unknown, index) =>
      validateExercise(exercise, `${path}.exercises[${index}]`, { format, rounds }, errors),
    )
  }

  if (value.repeat !== undefined) {
    const repeat = isRecord(value.repeat) ? value.repeat : { times: value.repeat }
    const rest = repeat.restSeconds ?? 0
    if (
      !isPositiveInteger(repeat.times) ||
      repeat.times > MAX_SETS ||
      !isNonNegativeNumber(rest) ||
      rest > MAX_SECONDS
    ) {
      errors.push({ code: 'invalidField', path: `${path}.repeat` })
    } else if (repeat.times > 1) {
      result.repeat = { times: repeat.times, restSeconds: rest }
    }
  }

  if (value.readySeconds !== undefined) {
    if (!isReadySeconds(value.readySeconds)) {
      errors.push({ code: 'invalidField', path: `${path}.readySeconds` })
    }
    result.readySeconds = value.readySeconds
  }

  return errors.length > errorCount ? null : (result as PlanFormatBlock)
}

function buildExercise(
  source: PlanBlockExercise,
  format: FormatKind,
  rounds: number,
  resolve: (query: string) => CatalogExercise | null,
): Exercise {
  const entry = resolve(source.exercise)
  const ref = entry
    ? namedCatalogRef(entry.id, source.name ?? '')
    : customExerciseRef(source.exercise)
  const given = METRICS.find((metric) => source[METRIC_FIELDS[metric]] !== undefined)
  // On the clock the work is the window, so an exercise needs no amount of its own.
  const metric = given ?? (format === 'timed' ? 'time' : (entry?.metric ?? 'reps'))
  const usual = format === 'timed' ? 'max' : (entry?.defaultValue ?? 10)
  const amounts = listOf(given ? source[METRIC_FIELDS[given]] : usual).map(
    (amount) => readAmount(amount, Number.POSITIVE_INFINITY) ?? null,
  )
  const weights = listOf(source.weightKg ?? null) as (number | null)[]
  const efforts = listOf(source.rpe ?? null) as (number | null)[]
  const at = <T>(values: T[], round: number): T | null =>
    (values.length > 1 ? values[round] : values[0]) ?? null
  // The seconds of a timed station are its work time.
  const window = format === 'timed' && metric === 'time' ? amountTop(amounts[0] ?? null) : null

  const exercise = createExercise({
    ref,
    sides: resolveSides({ ref, sides: !entry && source.perSide ? 'inTurn' : 'together' }),
    note: source.note ?? '',
    warmup: exerciseTakesWarmup(ref)
      ? (source.warmup ?? []).map(({ reps, weightKg }) => ({
          value: reps,
          weightKg: weightKg ?? null,
        }))
      : [],
    workSeconds: source.workSeconds ?? window,
    targets: Array.from({ length: rounds }, (_, round) =>
      createTarget({
        metric,
        value: format === 'timed' && metric === 'time' ? null : at(amounts, round),
        weightKg: at(weights, round),
        rpe: at(efforts, round),
      }),
    ),
  })
  return normalizeTargets(exercise, rounds)
}

/** The window of an `every` block that only gives its rest: the longest round, or exercise. */
function sizedWindow(
  exercises: Exercise[],
  rounds: number,
  per: 'round' | 'exercise',
  rest: number,
): number {
  const works = Array.from({ length: rounds }, (_, round) => {
    const current = exercises.map((exercise) => ({
      ...exercise,
      targets: [targetForRound(exercise, round)],
    }))
    return per === 'round'
      ? roundSeconds(current, 0)
      : Math.max(...current.map((exercise) => exerciseSeconds(exercise)))
  })
  return Math.max(1, windowSeconds(Math.max(...works) + rest))
}

/** A block of version 2 as a block of the model. `resolve` finds its exercises in the catalog. */
export function buildFormatBlock(
  source: PlanFormatBlock,
  resolve: (query: string) => CatalogExercise | null,
): Block {
  const rounds = source.format === 'amrap' ? 1 : source.rounds
  const exercises = source.exercises.map((exercise) =>
    buildExercise(exercise, source.format, rounds, resolve),
  )

  return createBlock(buildFormat(source, exercises), {
    exercises:
      source.format === 'timed'
        ? exercises.map((exercise) =>
            exercise.workSeconds === source.workSeconds
              ? { ...exercise, workSeconds: null }
              : exercise,
          )
        : exercises,
    repeat: { times: source.repeat?.times ?? 1, restSeconds: source.repeat?.restSeconds ?? 0 },
    readySeconds: source.readySeconds ?? null,
  })
}

function buildFormat(source: PlanFormatBlock, exercises: Exercise[]): Format {
  switch (source.format) {
    case 'untilDone':
      return {
        kind: 'untilDone',
        rounds: source.rounds,
        restBetweenExercises: source.restBetweenExercisesSeconds ?? 0,
        restBetweenRounds: source.restBetweenRoundsSeconds ?? DEFAULT_REST_SECONDS,
      }
    case 'timed':
      return {
        kind: 'timed',
        rounds: source.rounds,
        workSeconds: source.workSeconds,
        restSeconds: source.restSeconds ?? 0,
        restBetweenRounds: source.restBetweenRoundsSeconds ?? null,
      }
    case 'every': {
      const per = source.per ?? 'round'
      return {
        kind: 'every',
        rounds: source.rounds,
        seconds:
          source.everySeconds ??
          sizedWindow(exercises, source.rounds, per, source.restSeconds ?? 0),
        per,
        restBetweenRounds: source.restBetweenRoundsSeconds ?? 0,
      }
    }
    case 'amrap':
      return { kind: 'amrap', seconds: source.durationSeconds }
    case 'forTime':
      return { kind: 'forTime', rounds: source.rounds, capSeconds: source.timeCapSeconds ?? null }
  }
}

/** One value when all are the same, else the list. */
function perRound<T>(values: T[]): PerRound<T> | undefined {
  const [first] = values
  return values.every((value) => value === first) ? first : values
}

function exportExercise(exercise: Exercise, rounds: number, timed: boolean): PlanBlockExercise {
  const { ref } = exercise
  const id = exerciseCatalogId(ref)
  const targets: Target[] =
    exercise.targets.length > 1
      ? Array.from({ length: rounds }, (_, round) => targetForRound(exercise, round))
      : [targetForRound(exercise, 0)]
  const metric = targets[0]?.metric ?? 'reps'
  const weightKg = perRound(targets.map((target) => target.weightKg))
  const rpe = perRound(targets.map((target) => target.rpe))

  return {
    exercise: id ?? exerciseName(ref, 'en'),
    ...(id && ref.name ? { name: ref.name } : {}),
    ...(!id && exercise.sides !== 'together' ? { perSide: true } : {}),
    ...(timed && metric === 'time'
      ? {}
      : { [METRIC_FIELDS[metric]]: perRound(targets.map(({ value }) => writeAmount(value))) }),
    ...(weightKg === null ? {} : { weightKg }),
    ...(rpe === null ? {} : { rpe }),
    ...(exercise.note ? { note: exercise.note } : {}),
    ...(exercise.warmup.length > 0 && exerciseTakesWarmup(ref)
      ? {
          warmup: exercise.warmup.map(({ value, weightKg: weight }) => ({
            reps: value,
            ...(weight === null ? {} : { weightKg: weight }),
          })),
        }
      : {}),
    ...(timed && exercise.workSeconds !== null ? { workSeconds: exercise.workSeconds } : {}),
  }
}

function exportFormat(format: Format): PlanBlockFormat {
  switch (format.kind) {
    case 'untilDone':
      return {
        format: 'untilDone',
        rounds: format.rounds,
        ...(format.restBetweenExercises > 0
          ? { restBetweenExercisesSeconds: format.restBetweenExercises }
          : {}),
        restBetweenRoundsSeconds: format.restBetweenRounds,
      }
    case 'timed':
      return {
        format: 'timed',
        rounds: format.rounds,
        workSeconds: format.workSeconds,
        restSeconds: format.restSeconds,
        ...(format.restBetweenRounds === null
          ? {}
          : { restBetweenRoundsSeconds: format.restBetweenRounds }),
      }
    case 'every':
      return {
        format: 'every',
        rounds: format.rounds,
        everySeconds: format.seconds,
        ...(format.per === 'exercise' ? { per: 'exercise' } : {}),
        ...(format.restBetweenRounds > 0
          ? { restBetweenRoundsSeconds: format.restBetweenRounds }
          : {}),
      }
    case 'amrap':
      return { format: 'amrap', durationSeconds: format.seconds }
    case 'forTime':
      return {
        format: 'forTime',
        rounds: format.rounds,
        ...(format.capSeconds === null ? {} : { timeCapSeconds: format.capSeconds }),
      }
  }
}

/**
 * A block of the model as version 2 writes it. Only two things are left out: the description of a
 * free-text exercise, and a unit that changes from round to round, which takes the first one's.
 */
export function exportFormatBlock(block: Block): PlanFormatBlock {
  const rounds = formatRounds(block.format) ?? 1
  return {
    ...exportFormat(block.format),
    exercises: block.exercises.map((exercise) =>
      exportExercise(exercise, rounds, block.format.kind === 'timed'),
    ),
    ...(block.repeat.times > 1 ? { repeat: { ...block.repeat } } : {}),
    ...(block.readySeconds === null ? {} : { readySeconds: block.readySeconds }),
  }
}
