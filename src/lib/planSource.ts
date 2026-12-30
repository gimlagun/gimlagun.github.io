import {
  catalogExerciseRef,
  customExerciseRef,
  type Metric,
  type Routine,
  type RoutineInput,
} from './routines'
import type { Block, Exercise } from './blockModel'
import { createBlock, createExercise, createTarget, normalizeTargets } from './blockHelpers'
import { routineEstimate } from './timeEstimate'
import { circuitBlock, setsBlock, stationChangeSeconds } from '@/data/defaultRoutines/build'
import { exerciseTakesWarmup, namedCatalogRef, resolveSides } from './exerciseRef'
import { MAX_SECONDS, MAX_SETS, MAX_TARGET_VALUE, MAX_WEIGHT_KG } from './limits'
import { isRecord, isTimesPerWeek } from './validators'
import {
  exerciseCatalog,
  exerciseCatalogById,
  type CatalogExercise,
  type EquipmentId,
} from '@/data/exercises'
import { defaultRoutines, materializeLibraryRoutine } from '@/data/defaultRoutines'
import type { TrainingPlanInput } from './plans'
import { estimatedMinutes } from './format'
import {
  buildFormatBlock,
  isNonNegativeNumber,
  isPositiveInteger,
  isPositiveNumber,
  readCue,
  validateFormatBlock,
  validateWarmup,
  type PlanFormatBlock,
} from './planBlock'
import { fixPlanAnswer, relaxJson, type PlanAnswerFix } from './planAnswer'
import { isFollowUpPrompt, startsWithPlanBrief, withoutPromptExample } from './planPrompt'

/**
 * The AI-facing plan format. It is versioned: the app compiles it into routines and blocks.
 * Version 2, the one the prompts ask for, writes blocks as the model has them (`planBlock.ts`).
 * Version 1 names them by `kind`: the generator writes it, and older answers still import. Each
 * block is read by the field it has, so an answer that mixes both works too.
 */
export type PlanSource<Block extends AnyPlanSourceBlock = AnyPlanSourceBlock> = {
  planSourceVersion: 1 | 2
  name: string
  description?: string
  /** How often to train, from 1 to 7. */
  timesPerWeek: number
  /** The sessions that take turns, in order, each of them once. */
  days: PlanSourceDay[]
  routines: PlanSourceRoutine<Block>[]
}

/**
 * One of the source or user routines by name, or a library routine by id. Answers may still give
 * weekdays, rest days and repeats: reading them leaves only the order (`readDays`).
 */
export type PlanSourceDay = { routine: string } | { library: string }

export type PlanSourceRoutine<Block extends AnyPlanSourceBlock = AnyPlanSourceBlock> = {
  name: string
  description?: string
  blocks: Block[]
}

export type AnyPlanSourceBlock = PlanSourceBlock | PlanFormatBlock

/** What goes with the work of an exercise: how hard it should feel, and a short cue. */
export type PlanSourceCue = {
  /** Target effort, from 1 to 10. */
  rpe?: number
  note?: string
}

export type PlanSourceExercise = PlanSourceCue & {
  /** Catalog id or a catalog name; free text is kept but flagged. */
  exercise: string
  reps?: number
  seconds?: number
  meters?: number
  calories?: number
  weightKg?: number
}

/** One ramp-up set. `reps` counts in the unit of the exercise, like the sets it leads to. */
export type PlanSourceWarmupSet = { reps: number; weightKg?: number }

/** A block of version 1. */
export type PlanSourceBlock =
  | ({
      kind: 'sets'
      warmup?: PlanSourceWarmupSet[]
      sets: number
      restSeconds?: number
      /** Caps each set at this many seconds, like a circuit's round duration. */
      setDurationSeconds?: number
    } & PlanSourceExercise)
  | {
      kind: 'circuit'
      rounds: number
      exercises: PlanSourceExercise[]
      restBetweenExercisesSeconds?: number
      restBetweenRoundsSeconds?: number
      /** Caps each round at this many seconds, so a block can last an exact time. */
      roundDurationSeconds?: number
    }
  | (PlanSourceCue & {
      kind: 'interval'
      name?: string
      /** Catalog exercise the name stands for, so the workout can show it. */
      exercise?: string
      rounds: number
      workSeconds?: number
      workMeters?: number
      restSeconds?: number
    })
  | {
      kind: 'amrap'
      durationSeconds: number
      exercises: PlanSourceExercise[]
    }
  | {
      kind: 'emom'
      rounds: number
      everySeconds: number
      exercises: PlanSourceExercise[]
    }
  | {
      kind: 'ladder'
      /** Reps of every exercise, round by round. */
      scheme: number[]
      /** A target here only sets the unit, when it is not the exercise's own. */
      exercises: PlanSourceExercise[]
    }
  | {
      kind: 'forTime'
      rounds: number
      timeCapSeconds?: number
      exercises: PlanSourceExercise[]
    }

export type PlanSourceErrorCode =
  | 'invalidJson'
  | 'invalidVersion'
  | 'missingField'
  | 'invalidField'
  | 'duplicateRoutineName'
  | 'missingRoutine'
  | 'unknownLibraryRoutine'
  | 'conflictingMetric'
  | 'emptyPlan'
  | 'incomplete'
  | 'promptPasted'
  /** One routine where a plan was asked for, and the other way round. */
  | 'isRoutine'
  | 'isPlan'

export type PlanSourceError = {
  code: PlanSourceErrorCode
  path: string
  detail?: string
}

export type PlanSourceParseResult =
  | { ok: true; source: PlanSource; /** Ranges the app had to settle. */ fixes: PlanAnswerFix[] }
  | { ok: false; errors: PlanSourceError[] }

const LOCALES = ['en', 'es', 'eu'] as const

export function normalizeExerciseQuery(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Library routine ids closest to an unknown one, for the error detail. */
export function suggestLibraryRoutineIds(query: string, limit = 3): string[] {
  const tokens = normalizeExerciseQuery(query).split(' ').filter(Boolean)
  if (tokens.length === 0) {
    return []
  }

  return defaultRoutines
    .map((routine) => {
      const idTokens = new Set(normalizeExerciseQuery(routine.id).split(' '))
      const shared = tokens.filter((token) => idTokens.has(token)).length
      return { id: routine.id, score: shared / Math.max(tokens.length, idTokens.size) }
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ id }) => id)
}

/** Normalized names and name tokens per catalog entry, computed once per entry. */
const normalizedNames = new WeakMap<CatalogExercise, readonly string[]>()
const nameTokens = new WeakMap<CatalogExercise, ReadonlySet<string>>()

function entryNames(entry: CatalogExercise): readonly string[] {
  const cached = normalizedNames.get(entry)
  if (cached) {
    return cached
  }

  const names = LOCALES.map((locale) => normalizeExerciseQuery(entry.name[locale]))
  normalizedNames.set(entry, names)
  return names
}

const SMALL_WORDS = new Set(['the', 'a', 'an', 'with', 'of', 'de', 'del', 'con', 'la', 'el'])

/** The words of a name that tell exercises apart, in the singular. */
function looseWords(value: string): string[] {
  return normalizeExerciseQuery(value)
    .split(' ')
    .filter((word) => word && !SMALL_WORDS.has(word))
    .map((word) => word.replace(/iones$/, 'ion').replace(/s$/, ''))
}

/** Equal for "Push-up", "Push ups" and "Pushups". */
function looseKey(value: string): string {
  return looseWords(value).join('')
}

const looseKeys = new WeakMap<CatalogExercise, readonly string[]>()

function entryLooseKeys(entry: CatalogExercise): readonly string[] {
  const cached = looseKeys.get(entry)
  if (cached) {
    return cached
  }

  const keys = LOCALES.map((locale) => looseKey(entry.name[locale]))
  looseKeys.set(entry, keys)
  return keys
}

function entryNameTokens(entry: CatalogExercise): ReadonlySet<string> {
  const cached = nameTokens.get(entry)
  if (cached) {
    return cached
  }

  const tokens = new Set(entryNames(entry).flatMap((name) => name.split(' ').filter(Boolean)))
  nameTokens.set(entry, tokens)
  return tokens
}

const atLeastOne = (value: number): number => Math.max(1, Math.round(value))

function isAtMost(value: unknown, max: number): value is number {
  return typeof value === 'number' && value <= max
}

/** The largest value a metric field may hold: seconds have their own limit. */
function maxFor(field: string): number {
  return field === 'seconds' || field === 'workSeconds' ? MAX_SECONDS : MAX_TARGET_VALUE
}

function tryParseJson(text: string): unknown | null {
  try {
    return JSON.parse(text) as unknown
  } catch {
    return null
  }
}

function balancedObjectAt(text: string, start: number): string | null {
  let depth = 0
  let inString = false
  let escaped = false

  for (let index = start; index < text.length; index += 1) {
    const char = text[index]

    if (inString) {
      if (escaped) {
        escaped = false
      } else if (char === '\\') {
        escaped = true
      } else if (char === '"') {
        inString = false
      }
      continue
    }

    if (char === '"') {
      inString = true
    } else if (char === '{') {
      depth += 1
    } else if (char === '}') {
      depth -= 1
      if (depth === 0) {
        return text.slice(start, index + 1)
      }
    }
  }

  return null
}

/** The field that tells an answer from any other object: a plan's, or a single routine's. */
export type SourceVersionField = 'planSourceVersion' | 'routineSourceVersion'

export function hasSourceVersion(
  value: unknown,
  field: SourceVersionField = 'planSourceVersion',
): boolean {
  return isRecord(value) && value[field] !== undefined
}

/**
 * Pulls a JSON object out of an AI answer: bare JSON, a fenced block, or a
 * balanced object inside prose. An object that has the version field wins
 * over an earlier example, and the last one over earlier versions of a chat;
 * without one, the first object is used.
 */
export function extractJsonObject(
  text: string,
  versionField: SourceVersionField = 'planSourceVersion',
): unknown | null {
  const strict = findJsonObject(text, versionField)
  if (hasSourceVersion(strict, versionField)) {
    return strict
  }

  const start = text.search(/[{[]/)
  const relaxed = start === -1 ? null : findJsonObject(relaxJson(text.slice(start)), versionField)
  return hasSourceVersion(relaxed, versionField) ? relaxed : (strict ?? relaxed)
}

function findJsonObject(text: string, versionField: SourceVersionField): unknown | null {
  const trimmed = text.trim()
  const direct = tryParseJson(trimmed)
  if (direct !== null) {
    return direct
  }

  let first: unknown | null = null
  let plan: unknown | null = null

  for (const match of trimmed.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)) {
    const fenced = tryParseJson((match[1] ?? '').trim())
    if (hasSourceVersion(fenced, versionField)) {
      plan = fenced
    }
    first ??= fenced
  }
  if (plan !== null) {
    return plan
  }

  for (let start = trimmed.indexOf('{'); start !== -1; start = trimmed.indexOf('{', start + 1)) {
    const candidate = balancedObjectAt(trimmed, start)
    if (candidate === null) {
      continue
    }

    const parsed = tryParseJson(candidate)
    if (hasSourceVersion(parsed, versionField)) {
      plan = parsed
      start += candidate.length - 1
    }
    first ??= parsed
  }

  return plan ?? first
}

export type PlanSourceLocation = {
  /** The routine's name, or its 1-based position when the answer gives none. */
  routine?: string | number
  day?: number
  block?: number
  exercise?: number
  field?: string
}

/** Turns an error path such as `routines[1].blocks[0].sets` into its parts, counted from 1. */
export function locatePlanError(path: string, answer: string): PlanSourceLocation {
  const day = /^days\[(\d+)\](?:\.(\w+))?$/.exec(path)
  if (day) {
    return { day: Number(day[1]) + 1, field: day[2] }
  }

  const match =
    /^routines\[(\d+)\](?:\.blocks\[(\d+)\])?(?:\.exercises\[(\d+)\])?(?:\.(\w+)(?:\[\d+\](?:\.\w+)?)?)?$/.exec(
      path,
    )
  if (!match) {
    return { field: path || undefined }
  }

  const [, routineIndex, block, exercise, field] = match
  const parsed = extractJsonObject(answer)
  const routines = isRecord(parsed) && Array.isArray(parsed.routines) ? parsed.routines : []
  const routine: unknown = routines[Number(routineIndex)]
  const name = isRecord(routine) && typeof routine.name === 'string' ? routine.name.trim() : ''

  return {
    routine: name || Number(routineIndex) + 1,
    block: block === undefined ? undefined : Number(block) + 1,
    exercise: exercise === undefined ? undefined : Number(exercise) + 1,
    field,
  }
}

function validateExercise(
  value: Record<string, unknown>,
  path: string,
  errors: PlanSourceError[],
): PlanSourceExercise | null {
  if (typeof value.exercise !== 'string' || value.exercise.trim() === '') {
    errors.push({ code: 'missingField', path: `${path}.exercise` })
    return null
  }

  const metricFields = ['reps', 'seconds', 'meters', 'calories'] as const
  const present = metricFields.filter((field) => value[field] !== undefined)

  if (present.length > 1) {
    errors.push({
      code: 'conflictingMetric',
      path,
      detail: present.join(', '),
    })
    return null
  }

  for (const field of present) {
    if (!isPositiveNumber(value[field]) || value[field] > maxFor(field)) {
      errors.push({ code: 'invalidField', path: `${path}.${field}` })
      return null
    }
  }

  if (
    value.weightKg !== undefined &&
    (!isNonNegativeNumber(value.weightKg) || value.weightKg > MAX_WEIGHT_KG)
  ) {
    errors.push({ code: 'invalidField', path: `${path}.weightKg` })
    return null
  }

  return {
    exercise: value.exercise.trim(),
    reps: value.reps as number | undefined,
    seconds: value.seconds as number | undefined,
    meters: value.meters as number | undefined,
    calories: value.calories as number | undefined,
    weightKg: value.weightKg as number | undefined,
    ...readCue(value),
  }
}

function validateExercises(
  value: unknown,
  path: string,
  errors: PlanSourceError[],
): PlanSourceExercise[] {
  if (!Array.isArray(value) || value.length === 0) {
    errors.push({ code: 'missingField', path })
    return []
  }

  return value.flatMap((exercise: unknown, index) => {
    if (!isRecord(exercise)) {
      errors.push({ code: 'invalidField', path: `${path}[${index}]` })
      return []
    }

    return validateExercise(exercise, `${path}[${index}]`, errors) ?? []
  })
}

function validateBlock(
  value: unknown,
  path: string,
  errors: PlanSourceError[],
): AnyPlanSourceBlock | null {
  if (!isRecord(value)) {
    errors.push({ code: 'invalidField', path })
    return null
  }

  if (value.format !== undefined) {
    return validateFormatBlock(value, path, errors)
  }

  const errorCount = errors.length

  if (value.kind === 'sets') {
    if (!isPositiveInteger(value.sets) || !isAtMost(value.sets, MAX_SETS)) {
      errors.push({ code: 'invalidField', path: `${path}.sets` })
    }

    if (
      value.restSeconds !== undefined &&
      (!isNonNegativeNumber(value.restSeconds) || value.restSeconds > MAX_SECONDS)
    ) {
      errors.push({ code: 'invalidField', path: `${path}.restSeconds` })
    }

    if (
      value.setDurationSeconds !== undefined &&
      (!isPositiveNumber(value.setDurationSeconds) || value.setDurationSeconds > MAX_SECONDS)
    ) {
      errors.push({ code: 'invalidField', path: `${path}.setDurationSeconds` })
    }

    const warmup =
      value.warmup === undefined
        ? undefined
        : validateWarmup(value.warmup, `${path}.warmup`, errors)

    const exercise = validateExercise(value, path, errors)
    if (!exercise || errors.length > errorCount) {
      return null
    }

    return {
      kind: 'sets',
      sets: value.sets as number,
      restSeconds: value.restSeconds as number | undefined,
      setDurationSeconds: value.setDurationSeconds as number | undefined,
      warmup: warmup?.length ? warmup : undefined,
      ...exercise,
    }
  }

  if (value.kind === 'circuit') {
    if (!isPositiveInteger(value.rounds) || !isAtMost(value.rounds, MAX_SETS)) {
      errors.push({ code: 'invalidField', path: `${path}.rounds` })
    }

    for (const field of ['restBetweenExercisesSeconds', 'restBetweenRoundsSeconds'] as const) {
      const seconds = value[field]
      if (seconds !== undefined && (!isNonNegativeNumber(seconds) || seconds > MAX_SECONDS)) {
        errors.push({ code: 'invalidField', path: `${path}.${field}` })
      }
    }

    if (
      value.roundDurationSeconds !== undefined &&
      (!isPositiveNumber(value.roundDurationSeconds) || value.roundDurationSeconds > MAX_SECONDS)
    ) {
      errors.push({ code: 'invalidField', path: `${path}.roundDurationSeconds` })
    }

    const exercises = validateExercises(value.exercises, `${path}.exercises`, errors)

    if (errors.length > errorCount) {
      return null
    }

    return {
      kind: 'circuit',
      rounds: value.rounds as number,
      exercises,
      restBetweenExercisesSeconds: value.restBetweenExercisesSeconds as number | undefined,
      restBetweenRoundsSeconds: value.restBetweenRoundsSeconds as number | undefined,
      roundDurationSeconds: value.roundDurationSeconds as number | undefined,
    }
  }

  if (value.kind === 'interval') {
    if (!isPositiveInteger(value.rounds) || !isAtMost(value.rounds, MAX_SETS)) {
      errors.push({ code: 'invalidField', path: `${path}.rounds` })
    }

    if (value.name !== undefined && typeof value.name !== 'string') {
      errors.push({ code: 'invalidField', path: `${path}.name` })
    }

    if (value.exercise !== undefined && typeof value.exercise !== 'string') {
      errors.push({ code: 'invalidField', path: `${path}.exercise` })
    }

    const workFields = ['workSeconds', 'workMeters'] as const
    const present = workFields.filter((field) => value[field] !== undefined)
    if (present.length > 1) {
      errors.push({ code: 'conflictingMetric', path, detail: present.join(', ') })
    }
    for (const field of present) {
      if (!isPositiveNumber(value[field]) || value[field] > maxFor(field)) {
        errors.push({ code: 'invalidField', path: `${path}.${field}` })
      }
    }

    if (
      value.restSeconds !== undefined &&
      (!isNonNegativeNumber(value.restSeconds) || value.restSeconds > MAX_SECONDS)
    ) {
      errors.push({ code: 'invalidField', path: `${path}.restSeconds` })
    }

    if (errors.length > errorCount) {
      return null
    }

    return {
      kind: 'interval',
      name: value.name as string | undefined,
      exercise: value.exercise as string | undefined,
      rounds: value.rounds as number,
      workSeconds: value.workSeconds as number | undefined,
      workMeters: value.workMeters as number | undefined,
      restSeconds: value.restSeconds as number | undefined,
      ...readCue(value),
    }
  }

  if (value.kind === 'amrap') {
    if (!isPositiveNumber(value.durationSeconds) || value.durationSeconds > MAX_SECONDS) {
      errors.push({ code: 'invalidField', path: `${path}.durationSeconds` })
    }

    const exercises = validateExercises(value.exercises, `${path}.exercises`, errors)

    if (errors.length > errorCount) {
      return null
    }

    return {
      kind: 'amrap',
      durationSeconds: value.durationSeconds as number,
      exercises,
    }
  }

  if (value.kind === 'emom') {
    if (!isPositiveInteger(value.rounds) || !isAtMost(value.rounds, MAX_SETS)) {
      errors.push({ code: 'invalidField', path: `${path}.rounds` })
    }

    if (!isPositiveNumber(value.everySeconds) || value.everySeconds > MAX_SECONDS) {
      errors.push({ code: 'invalidField', path: `${path}.everySeconds` })
    }

    const exercises = validateExercises(value.exercises, `${path}.exercises`, errors)

    if (errors.length > errorCount) {
      return null
    }

    return {
      kind: 'emom',
      rounds: value.rounds as number,
      everySeconds: value.everySeconds as number,
      exercises,
    }
  }

  if (value.kind === 'ladder') {
    const { scheme } = value
    if (!Array.isArray(scheme) || scheme.length === 0) {
      errors.push({ code: 'missingField', path: `${path}.scheme` })
    } else if (
      scheme.length > MAX_SETS ||
      !scheme.every((step) => isPositiveInteger(step) && step <= MAX_TARGET_VALUE)
    ) {
      errors.push({ code: 'invalidField', path: `${path}.scheme` })
    }

    const exercises = validateExercises(value.exercises, `${path}.exercises`, errors)

    if (errors.length > errorCount) {
      return null
    }

    return { kind: 'ladder', scheme: scheme as number[], exercises }
  }

  if (value.kind === 'forTime') {
    if (!isPositiveInteger(value.rounds) || !isAtMost(value.rounds, MAX_SETS)) {
      errors.push({ code: 'invalidField', path: `${path}.rounds` })
    }

    if (
      value.timeCapSeconds !== undefined &&
      (!isPositiveNumber(value.timeCapSeconds) || value.timeCapSeconds > MAX_SECONDS)
    ) {
      errors.push({ code: 'invalidField', path: `${path}.timeCapSeconds` })
    }

    const exercises = validateExercises(value.exercises, `${path}.exercises`, errors)

    if (errors.length > errorCount) {
      return null
    }

    return {
      kind: 'forTime',
      rounds: value.rounds as number,
      timeCapSeconds: value.timeCapSeconds as number | undefined,
      exercises,
    }
  }

  errors.push({ code: 'invalidField', path: `${path}.kind` })
  return null
}

export function validateRoutines(value: unknown, errors: PlanSourceError[]): PlanSourceRoutine[] {
  // An empty list is valid when every training day is a library day.
  if (!Array.isArray(value)) {
    errors.push({ code: 'missingField', path: 'routines' })
    return []
  }

  const names = new Set<string>()
  const routines: PlanSourceRoutine[] = []

  value.forEach((entry, index) => {
    const path = `routines[${index}]`
    if (!isRecord(entry)) {
      errors.push({ code: 'invalidField', path })
      return
    }

    if (typeof entry.name !== 'string' || entry.name.trim() === '') {
      errors.push({ code: 'missingField', path: `${path}.name` })
      return
    }

    const name = entry.name.trim()
    const key = normalizeExerciseQuery(name)
    if (names.has(key)) {
      errors.push({ code: 'duplicateRoutineName', path: `${path}.name`, detail: name })
      return
    }
    names.add(key)

    if (entry.description !== undefined && typeof entry.description !== 'string') {
      errors.push({ code: 'invalidField', path: `${path}.description` })
    }

    const blocks: AnyPlanSourceBlock[] = []
    if (!Array.isArray(entry.blocks) || entry.blocks.length === 0) {
      errors.push({ code: 'missingField', path: `${path}.blocks` })
    } else {
      entry.blocks.forEach((block, blockIndex) => {
        const validated = validateBlock(block, `${path}.blocks[${blockIndex}]`, errors)
        if (validated) {
          blocks.push(validated)
        }
      })
    }

    routines.push({
      name,
      description: entry.description as string | undefined,
      blocks,
    })
  })

  return routines
}

/** A day as the answer has it: a null routine is rest. */
type AnswerDay = {
  index: number
  weekday: number | null
  day: { routine: string | null } | { library: string }
}

function validateDays(value: unknown, errors: PlanSourceError[]): AnswerDay[] {
  if (!Array.isArray(value) || value.length === 0) {
    errors.push({ code: 'missingField', path: 'days' })
    return []
  }

  const days: AnswerDay[] = []

  value.forEach((entry, index) => {
    const path = `days[${index}]`
    if (!isRecord(entry)) {
      errors.push({ code: 'invalidField', path })
      return
    }

    const weekday = typeof entry.weekday === 'number' ? entry.weekday : null

    if (entry.library !== undefined) {
      if (entry.routine !== undefined) {
        errors.push({ code: 'invalidField', path })
        return
      }

      if (typeof entry.library !== 'string' || entry.library.trim() === '') {
        errors.push({ code: 'invalidField', path: `${path}.library` })
        return
      }

      const libraryId = entry.library.trim()
      if (!defaultRoutines.some((routine) => routine.id === libraryId)) {
        errors.push({
          code: 'unknownLibraryRoutine',
          path: `${path}.library`,
          detail: [libraryId, ...suggestLibraryRoutineIds(libraryId)].join(' · '),
        })
        return
      }

      days.push({ index, weekday, day: { library: libraryId } })
      return
    }

    if (entry.routine !== null && typeof entry.routine !== 'string') {
      errors.push({ code: 'invalidField', path: `${path}.routine` })
      return
    }

    days.push({
      index,
      weekday,
      day: { routine: entry.routine === null ? null : entry.routine.trim() },
    })
  })

  return days
}

/**
 * The sessions of an answer: in the order of its weekdays when every day has one, else as written,
 * without the rest days and without what repeats. A plan has each routine once.
 */
function readDays(
  answerDays: readonly AnswerDay[],
  definedNames: ReadonlyMap<string, string>,
): { days: PlanSourceDay[]; trainingDays: number } {
  const ordered = answerDays.every(({ weekday }) => weekday !== null)
    ? [...answerDays].sort((a, b) => (a.weekday ?? 0) - (b.weekday ?? 0))
    : answerDays
  const training = ordered.flatMap(({ day }): PlanSourceDay[] => {
    if ('library' in day) {
      return [day]
    }
    // One spelling per routine: a day may name it with other capitals.
    return day.routine === null
      ? []
      : [{ routine: definedNames.get(normalizeExerciseQuery(day.routine)) ?? day.routine }]
  })
  const byKey = new Map(
    training.map((day) => [
      'library' in day ? `library:${day.library}` : normalizeExerciseQuery(day.routine),
      day,
    ]),
  )

  return { days: [...byKey.values()], trainingDays: training.length }
}

/** Validates a parsed value and normalizes it into a PlanSource. */
export function validatePlanSource(
  value: unknown,
  existingRoutineNames: string[] = [],
): PlanSourceParseResult {
  if (!isRecord(value)) {
    return { ok: false, errors: [{ code: 'invalidJson', path: '$' }] }
  }

  const errors: PlanSourceError[] = []

  const version = value.planSourceVersion
  if (version !== 1 && version !== 2) {
    errors.push({ code: 'invalidVersion', path: 'planSourceVersion' })
  }

  if (typeof value.name !== 'string' || value.name.trim() === '') {
    errors.push({ code: 'missingField', path: 'name' })
  }

  if (value.description !== undefined && typeof value.description !== 'string') {
    errors.push({ code: 'invalidField', path: 'description' })
  }

  if (value.timesPerWeek !== undefined && !isTimesPerWeek(value.timesPerWeek)) {
    errors.push({ code: 'invalidField', path: 'timesPerWeek' })
  }

  const answerDays = validateDays(value.days, errors)
  const routines = validateRoutines(value.routines, errors)

  const definedNames = new Map(
    routines.map((routine) => [normalizeExerciseQuery(routine.name), routine.name]),
  )
  const routineNames = new Set(definedNames.keys())
  for (const name of existingRoutineNames) {
    routineNames.add(normalizeExerciseQuery(name))
  }

  for (const { day, index } of answerDays) {
    if (
      'routine' in day &&
      day.routine !== null &&
      !routineNames.has(normalizeExerciseQuery(day.routine))
    ) {
      errors.push({ code: 'missingRoutine', path: `days[${index}].routine`, detail: day.routine })
    }
  }

  const { days, trainingDays } = readDays(answerDays, definedNames)
  if (answerDays.length > 0 && days.length === 0) {
    errors.push({ code: 'emptyPlan', path: 'days' })
  }

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    source: {
      planSourceVersion: version === 2 ? 2 : 1,
      name: (value.name as string).trim(),
      description: value.description as string | undefined,
      timesPerWeek: isTimesPerWeek(value.timesPerWeek)
        ? value.timesPerWeek
        : Math.min(7, trainingDays),
      days,
      routines,
    },
    fixes: [],
  }
}

export function parsePlanSource(
  answer: string,
  options: { existingRoutineNames?: string[] } = {},
): PlanSourceParseResult {
  // The prompts hold an example plan, which must never pass for the answer.
  const text = withoutPromptExample(answer)
  const extracted = isFollowUpPrompt(text) ? null : extractJsonObject(text)
  if (isFollowUpPrompt(text) || (startsWithPlanBrief(text) && !hasSourceVersion(extracted))) {
    return { ok: false, errors: [{ code: 'promptPasted', path: '' }] }
  }

  // A cut-off or mistyped plan still holds smaller objects: report the plan, not their fields.
  const isPlan = hasSourceVersion(extracted)
  if (
    !isPlan &&
    (text.includes('planSourceVersion') || (extracted === null && text.includes('{')))
  ) {
    return { ok: false, errors: [{ code: 'incomplete', path: '' }] }
  }

  if (extracted === null) {
    return { ok: false, errors: [{ code: 'invalidJson', path: '$' }] }
  }
  if (hasSourceVersion(extracted, 'routineSourceVersion')) {
    return { ok: false, errors: [{ code: 'isRoutine', path: '' }] }
  }

  const { value, fixes } = fixPlanAnswer(extracted)
  const result = validatePlanSource(value, options.existingRoutineNames)
  return result.ok ? { ...result, fixes } : result
}

export type ExerciseResolution =
  | { kind: 'matched'; entry: CatalogExercise }
  | { kind: 'ambiguous'; candidates: CatalogExercise[] }
  | { kind: 'unknown' }

export function resolveCatalogExercise(
  catalog: CatalogExercise[],
  query: string,
): ExerciseResolution {
  const trimmed = query.trim()
  const byId = catalog.find((entry) => entry.id === trimmed)
  if (byId) {
    return { kind: 'matched', entry: byId }
  }

  const normalized = normalizeExerciseQuery(trimmed)
  if (!normalized) {
    return { kind: 'unknown' }
  }

  const matches = catalog.filter((entry) => entryNames(entry).some((name) => name === normalized))

  if (matches.length === 1) {
    const entry = matches[0]
    if (entry) {
      return { kind: 'matched', entry }
    }
  }

  if (matches.length > 1) {
    return { kind: 'ambiguous', candidates: matches }
  }

  const key = looseKey(trimmed)
  const loose = key ? catalog.filter((entry) => entryLooseKeys(entry).includes(key)) : []
  if (loose[0] && loose.length === 1) {
    return { kind: 'matched', entry: loose[0] }
  }

  return loose.length > 1 ? { kind: 'ambiguous', candidates: loose } : { kind: 'unknown' }
}

/** Words that name equipment in an exercise: "Barbell bench press" is the bench press. */
const EQUIPMENT_WORDS: Record<string, EquipmentId> = {
  barbell: 'barbell',
  bb: 'barbell',
  barra: 'barbell',
  dumbbell: 'dumbbell',
  db: 'dumbbell',
  mancuerna: 'dumbbell',
  kettlebell: 'kettlebell',
  kb: 'kettlebell',
  cable: 'cable',
}

/** The one entry whose name only lacks the equipment it is done with, or null. */
function matchWithoutEquipment(catalog: CatalogExercise[], query: string): CatalogExercise | null {
  const words = looseWords(query)
  const named = words.flatMap((word) => EQUIPMENT_WORDS[word] ?? [])
  const key = words.filter((word) => !EQUIPMENT_WORDS[word]).join('')
  if (named.length === 0 || !key) {
    return null
  }

  const matches = catalog.filter(
    (entry) =>
      named.every(
        (item) => entry.equipment.includes(item) || entry.optionalEquipment?.includes(item),
      ) && entryLooseKeys(entry).includes(key),
  )
  return matches.length === 1 ? (matches[0] ?? null) : null
}

/**
 * A first choice for every exercise the catalog does not settle by itself, so nothing blocks the
 * review: the same exercise under a longer name, else the text as the AI wrote it. A merely
 * similar exercise is only suggested, never chosen.
 */
export function defaultExerciseChoices(
  source: PlanSource,
  catalog: CatalogExercise[],
): Record<string, ExerciseOverride> {
  const queries = source.routines.flatMap((routine) =>
    routine.blocks.flatMap((block) =>
      'format' in block
        ? block.exercises.map(({ exercise }) => exercise)
        : block.kind === 'sets'
          ? [block.exercise]
          : block.kind === 'interval'
            ? []
            : block.exercises.map(({ exercise }) => exercise),
    ),
  )

  return Object.fromEntries(
    [...new Set(queries)].flatMap((query): [string, ExerciseOverride][] => {
      const resolution = resolveCatalogExercise(catalog, query)
      if (resolution.kind === 'matched') {
        return []
      }

      const entry =
        resolution.kind === 'ambiguous'
          ? resolution.candidates[0]
          : matchWithoutEquipment(catalog, query)
      return [[query, entry?.id ?? 'free']]
    }),
  )
}

/** Closest catalog entries by shared name tokens, for the preview suggestions. */
export function suggestCatalogExercises(
  catalog: CatalogExercise[],
  query: string,
  limit = 3,
): CatalogExercise[] {
  const tokens = new Set(normalizeExerciseQuery(query).split(' ').filter(Boolean))
  if (tokens.size === 0) {
    return []
  }

  return catalog
    .map((entry) => {
      const entryTokens = entryNameTokens(entry)
      let shared = 0
      for (const token of tokens) {
        if (entryTokens.has(token)) {
          shared += 1
        }
      }
      return { entry, score: shared / Math.max(tokens.size, entryTokens.size) }
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ entry }) => entry)
}

export type PlanImportWarning = {
  code: 'unknownExercise' | 'ambiguousExercise' | 'longSession' | 'noRestDay'
  params?: Record<string, string | number>
}

/** A catalog id to force a match, or 'free' to keep the query as free text. */
export type ExerciseOverride = string | 'free'

export type CompilePlanSourceOptions = {
  catalog: CatalogExercise[]
  existingRoutines: (Pick<Routine, 'id' | 'name'> & { libraryRoutineId?: string | null })[]
  targetMinutes?: number | null
  exerciseOverrides?: Record<string, ExerciseOverride>
  /** Language for library routines materialized by a library day. */
  language?: string
  /**
   * Uses the user's routine when a source routine has its name (default), as the
   * refresh of a plan does. New plans only share a stock name such as "Full body
   * A", so their routine is created under a numbered one instead.
   */
  reuseByName?: boolean
}

export type CompiledPlanSource = {
  /** New routines to create; routines reused by name are not included. */
  routines: RoutineInput[]
  /**
   * One per day of the source, in the same order. `routineId` is the user's library routine for the
   * day, which may share its name with another.
   */
  days: { routineName: string | null; routineId?: string }[]
  plan: Omit<TrainingPlanInput, 'routineIds'>
  warnings: PlanImportWarning[]
  exercises: { query: string; resolution: ExerciseResolution }[]
}

function explicitTarget(exercise: PlanSourceExercise): { metric: Metric; value: number } | null {
  if (exercise.seconds !== undefined) {
    return { metric: 'time', value: exercise.seconds }
  }

  if (exercise.meters !== undefined) {
    return { metric: 'distance', value: exercise.meters }
  }

  if (exercise.calories !== undefined) {
    return { metric: 'calories', value: exercise.calories }
  }

  if (exercise.reps !== undefined) {
    return { metric: 'reps', value: exercise.reps }
  }

  return null
}

/** The exercise of a source exercise whose `exercise` is a catalog id, or else free text. */
export function exerciseFromSource(source: PlanSourceExercise): Exercise {
  const entry = exerciseCatalogById.get(source.exercise)
  const explicit = explicitTarget(source)
  const ref = entry ? catalogExerciseRef(entry.id) : customExerciseRef(source.exercise)
  return createExercise({
    ref,
    sides: resolveSides({ ref, sides: 'together' }),
    targets: [
      createTarget({
        metric: explicit?.metric ?? entry?.metric ?? 'reps',
        value: explicit?.value ?? entry?.defaultValue ?? 10,
        weightKg: source.weightKg ?? null,
        rpe: source.rpe ?? null,
      }),
    ],
    note: source.note ?? '',
  })
}

/** The name itself, or the first numbered variant ("Full body A 2") that is not taken. */
export function numberedName(name: string, isTaken: (name: string) => boolean): string {
  let candidate = name
  for (let variant = 2; isTaken(candidate); variant += 1) {
    candidate = `${name} ${variant}`
  }

  return candidate
}

/** A copy of a copy counts on: "Day 2" gives "Day 3", not "Day 2 2", when there is a "Day". */
export function copyNameOf(name: string, isTaken: (name: string) => boolean): string {
  const original = name.replace(/ \d+$/, '')
  return numberedName(isTaken(original) ? original : name, isTaken)
}

/**
 * One block of version 1 as a block, on the clock like the library routines. The source lists work +
 * rest; the window is sized here, so a swapped exercise resizes it.
 */
export function buildSourceBlock(
  block: PlanSourceBlock,
  buildExercise: (source: PlanSourceExercise) => Exercise,
): Block {
  switch (block.kind) {
    case 'sets': {
      const exercise = buildExercise(block)
      return setsBlock(
        {
          ...exercise,
          warmup: exerciseTakesWarmup(exercise.ref)
            ? (block.warmup ?? []).map(({ reps, weightKg }) => ({
                value: reps,
                weightKg: weightKg ?? null,
              }))
            : [],
        },
        block.sets,
        block.restSeconds ?? 90,
        block.setDurationSeconds ?? null,
      )
    }
    case 'circuit': {
      const exercises = block.exercises.map(buildExercise)
      return circuitBlock(
        exercises,
        block.rounds,
        block.restBetweenExercisesSeconds ?? stationChangeSeconds(exercises),
        block.restBetweenRoundsSeconds ?? 60,
        block.roundDurationSeconds ?? null,
      )
    }
    case 'amrap':
      return createBlock(
        { kind: 'amrap', seconds: atLeastOne(block.durationSeconds) },
        { exercises: block.exercises.map(buildExercise) },
      )
    case 'emom':
      return createBlock(
        {
          kind: 'every',
          rounds: atLeastOne(block.rounds),
          seconds: atLeastOne(block.everySeconds),
          per: 'round',
          restBetweenRounds: 0,
        },
        { exercises: block.exercises.map(buildExercise) },
      )
    case 'ladder': {
      const rounds = block.scheme.length
      return createBlock(
        { kind: 'forTime', rounds, capSeconds: null },
        {
          exercises: block.exercises.map((source) => {
            const exercise = buildExercise(source)
            const [base] = exercise.targets
            return normalizeTargets(
              {
                ...exercise,
                targets: block.scheme.map((value) => createTarget({ ...base, value })),
              },
              rounds,
            )
          }),
        },
      )
    }
    case 'forTime':
      return createBlock(
        {
          kind: 'forTime',
          rounds: atLeastOne(block.rounds),
          capSeconds: block.timeCapSeconds ? atLeastOne(block.timeCapSeconds) : null,
        },
        { exercises: block.exercises.map(buildExercise) },
      )
    case 'interval': {
      // It only picks the figure: one the catalog does not know is not worth a question.
      const shown = block.exercise ? resolveCatalogExercise(exerciseCatalog, block.exercise) : null
      const name = block.name?.trim() ?? ''
      const ref =
        shown?.kind === 'matched' ? namedCatalogRef(shown.entry.id, name) : customExerciseRef(name)
      const distance = block.workMeters !== undefined
      const work = block.workSeconds ?? 60
      const rest = Math.max(0, block.restSeconds ?? 0)
      const exercise = createExercise({
        ref,
        targets: [
          distance
            ? createTarget({
                metric: 'distance',
                value: Math.max(0, block.workMeters ?? 0),
                rpe: block.rpe ?? null,
              })
            : createTarget({ metric: 'time', value: null, rpe: block.rpe ?? null }),
        ],
        note: block.note ?? '',
      })
      return createBlock(
        distance
          ? {
              kind: 'untilDone',
              rounds: atLeastOne(block.rounds),
              restBetweenExercises: 0,
              restBetweenRounds: rest,
            }
          : {
              kind: 'timed',
              rounds: atLeastOne(block.rounds),
              workSeconds: atLeastOne(work),
              restSeconds: rest,
              restBetweenRounds: null,
            },
        { exercises: [exercise] },
      )
    }
  }
}

export function compilePlanSource(
  source: PlanSource,
  options: CompilePlanSourceOptions,
): CompiledPlanSource {
  const existingNames = new Set(
    options.existingRoutines.map((routine) => normalizeExerciseQuery(routine.name)),
  )
  const overrides = options.exerciseOverrides ?? {}
  const warnings: PlanImportWarning[] = []
  const resolutions = new Map<string, ExerciseResolution>()
  const routines: RoutineInput[] = []
  const reuseByName = options.reuseByName ?? true
  /** Source routines that need another name, by their normalized name in the source. */
  const renamed = new Map<string, string>()

  if (!reuseByName) {
    // A day of the same plan may bring a library routine with the same name.
    const reserved = new Set([
      ...existingNames,
      ...source.days.flatMap((day) => {
        const library =
          'library' in day
            ? materializeLibraryRoutine(
                day.library,
                options.existingRoutines,
                options.language ?? 'en',
              )
            : null
        return library ? [normalizeExerciseQuery(library.routine.name)] : []
      }),
    ])
    const taken = new Set([
      ...reserved,
      ...source.routines.map((routine) => normalizeExerciseQuery(routine.name)),
    ])

    for (const { name } of source.routines) {
      if (reserved.has(normalizeExerciseQuery(name))) {
        const unique = copyNameOf(name, (value) => taken.has(normalizeExerciseQuery(value)))
        taken.add(normalizeExerciseQuery(unique))
        renamed.set(normalizeExerciseQuery(name), unique)
      }
    }
  }

  function resolve(query: string): CatalogExercise | null {
    const override = overrides[query]

    if (override === 'free') {
      resolutions.set(query, { kind: 'unknown' })
      return null
    }

    if (override) {
      const entry = options.catalog.find((candidate) => candidate.id === override) ?? null
      resolutions.set(query, entry ? { kind: 'matched', entry } : { kind: 'unknown' })
      return entry
    }

    const resolution = resolveCatalogExercise(options.catalog, query)
    resolutions.set(query, resolution)

    if (resolution.kind === 'ambiguous') {
      warnings.push({ code: 'ambiguousExercise', params: { exercise: query } })
      return null
    }

    if (resolution.kind === 'unknown') {
      warnings.push({ code: 'unknownExercise', params: { exercise: query } })
      return null
    }

    return resolution.entry
  }

  function buildExercise(sourceExercise: PlanSourceExercise): Exercise {
    const entry = resolve(sourceExercise.exercise)
    const explicit = explicitTarget(sourceExercise)
    const metric = explicit?.metric ?? entry?.metric ?? 'reps'
    const value = explicit?.value ?? (entry && entry.metric === metric ? entry.defaultValue : 10)

    const ref = entry ? catalogExerciseRef(entry.id) : customExerciseRef(sourceExercise.exercise)
    return createExercise({
      ref,
      sides: resolveSides({ ref, sides: 'together' }),
      targets: [
        createTarget({
          metric,
          value,
          weightKg: sourceExercise.weightKg ?? null,
          rpe: sourceExercise.rpe ?? null,
        }),
      ],
      note: sourceExercise.note ?? '',
    })
  }

  for (const sourceRoutine of source.routines) {
    if (reuseByName && existingNames.has(normalizeExerciseQuery(sourceRoutine.name))) {
      continue
    }

    const routine: RoutineInput = {
      name: renamed.get(normalizeExerciseQuery(sourceRoutine.name)) ?? sourceRoutine.name,
      description: sourceRoutine.description?.trim() ?? '',
      blocks: sourceRoutine.blocks.map((block) =>
        'format' in block
          ? buildFormatBlock(block, resolve)
          : buildSourceBlock(block, buildExercise),
      ),
    }
    routines.push(routine)

    if (
      options.targetMinutes &&
      routineEstimate(routine.blocks) > options.targetMinutes * 60 * 1.2
    ) {
      warnings.push({
        code: 'longSession',
        params: {
          routine: routine.name,
          minutes: estimatedMinutes(routineEstimate(routine.blocks)),
        },
      })
    }
  }

  if (source.timesPerWeek === 7) {
    warnings.push({ code: 'noRestDay' })
  }

  const language = options.language ?? 'en'
  const materializedByLibraryId = new Map<string, string>()
  const days = source.days.map((day) => {
    if (!('library' in day)) {
      return { routineName: renamed.get(normalizeExerciseQuery(day.routine)) ?? day.routine }
    }

    const materialized = materializeLibraryRoutine(day.library, options.existingRoutines, language)
    if (!materialized) {
      return { routineName: null }
    }

    if (materialized.kind === 'existing') {
      return {
        routineName: materialized.routine.name,
        routineId: materialized.routine.id,
      }
    }

    let routineName = materializedByLibraryId.get(day.library)
    if (!routineName) {
      routineName = materialized.routine.name
      materializedByLibraryId.set(day.library, routineName)
      routines.push(materialized.routine)

      const seconds = routineEstimate(materialized.routine.blocks)
      if (options.targetMinutes && seconds > options.targetMinutes * 60 * 1.2) {
        warnings.push({
          code: 'longSession',
          params: { routine: routineName, minutes: estimatedMinutes(seconds) },
        })
      }
    }

    return { routineName }
  })

  const uniqueWarnings = warnings.filter(
    (warning, index) =>
      warnings.findIndex(
        (candidate) =>
          candidate.code === warning.code &&
          JSON.stringify(candidate.params) === JSON.stringify(warning.params),
      ) === index,
  )

  return {
    routines,
    days,
    plan: {
      name: source.name,
      description: source.description?.trim() ?? '',
      timesPerWeek: source.timesPerWeek,
    },
    warnings: uniqueWarnings,
    exercises: [...resolutions.entries()].map(([query, resolution]) => ({ query, resolution })),
  }
}
