/*
 * Shorter, longer, easier and harder for any routine: docs/routine-generator.md, "Shorter, longer,
 * easier, harder". Blocks carry no role, so it is inferred from the exercises.
 */
import {
  alternativeExercises,
  exerciseCatalogById,
  muscleWork,
  type CatalogExercise,
  type EquipmentId,
  type MovementPatternId,
  type MuscleId,
} from '@/data/exercises'
import {
  defaultWarmupIds,
  equipmentPresets,
  jumpIds,
  powerIds,
  skillLiftIds,
  standInIds,
  warmupByPattern,
  type ExperienceLevel,
} from '@/data/planTemplates'
import { blockExercises, blockOccurrences, routineEstimatedSeconds } from './blocks'
import { catalogExercise, exerciseEquipment } from './exerciseRef'
import {
  pickExercise,
  setsBlock,
  swapFitsOptions,
  toRoutineBlock,
  type GeneratorOptions,
} from './planGenerator'
import { weeklyMuscleVolume } from './planVolume'
import { createRng, hashString } from './random'
import {
  catalogExerciseRef,
  type Exercise,
  type ExerciseRef,
  type Metric,
  type RoutineBlock,
} from './routines'
import { drillIds, MAX_SETS_PER_MUSCLE, maxExercises, regionOf, type Region } from './sessionFit'
import { editBlocks } from './swapExercise'

export type AdjustDirection = 'shorter' | 'longer' | 'easier' | 'harder'

/** What changed, with the refs so the screen can name the exercises in its language. */
export type Adjustment =
  | { type: 'sets' | 'rounds'; delta: 1 | -1; refs: ExerciseRef[] }
  | { type: 'amount'; refs: ExerciseRef[]; metric: Metric; from: number; to: number }
  /** The length of a block that runs on a clock, in seconds. */
  | { type: 'duration'; refs: ExerciseRef[]; from: number; to: number }
  | { type: 'swap'; from: ExerciseRef; to: ExerciseRef }
  | { type: 'removed' | 'added'; refs: ExerciseRef[] }

export type AdjustResult = { blocks: RoutineBlock[]; changes: Adjustment[] }

type Step = { blocks: RoutineBlock[]; change: Adjustment }

/** About 10 minutes, and no less than 3 for the press to be worth anything. */
const TIME_STEP_SECONDS = 10 * 60
const MIN_TIME_CHANGE_SECONDS = 3 * 60
/** Long easy cardio changes in steps of 5 minutes and stays within these. */
const STEADY_STEP_SECONDS = 5 * 60
const MAX_STEADY_SECONDS = 30 * 60
const MAX_ONLY_STEADY_SECONDS = 60 * 60
const MAX_REPS = 15
const MIN_REPS = 5
const REP_STEP = 2
const HARDER_START_REPS = 8
/** One exercise alone would hardly be felt. */
const EXERCISES_PER_PRESS = 2
const AMOUNT_SHARE = 0.2

const multiJoint: ReadonlySet<MovementPatternId> = new Set([
  'squat',
  'lunge',
  'hinge',
  'h-push',
  'v-push',
  'h-pull',
  'v-pull',
])
const accessoryPatterns: ReadonlySet<MovementPatternId> = new Set([
  'isolation',
  'core',
  'carry',
  'mobility',
])
const warmupIds: ReadonlySet<string> = new Set([
  ...Object.values(warmupByPattern).flat(),
  ...defaultWarmupIds,
  ...drillIds,
])
const explosiveIds: ReadonlySet<string> = new Set([...powerIds, ...jumpIds])

type Role = 'main' | 'secondary' | 'accessory'
const roleRank: Record<Role, number> = { main: 2, secondary: 1, accessory: 0 }

function refsOf(block: RoutineBlock): ExerciseRef[] {
  if (block.kind === 'interval') {
    return [
      block.catalogId
        ? catalogExerciseRef(block.catalogId, block.name || null)
        : { source: 'custom', name: block.name, description: '' },
    ]
  }
  return blockExercises(block).map((exercise) => exercise.ref)
}

function entriesOf(block: RoutineBlock): CatalogExercise[] {
  if (block.kind === 'interval') {
    const entry = block.catalogId ? exerciseCatalogById.get(block.catalogId) : undefined
    return entry ? [entry] : []
  }
  return blockExercises(block).flatMap((exercise) => catalogExercise(exercise.ref) ?? [])
}

/** A single bout of cardio: a jog to warm up, a walk to cool down, or easy cardio as the work. */
function singleCardioSeconds(block: RoutineBlock): number | null {
  const entries = entriesOf(block)
  if (entries.length !== 1 || entries[0]?.pattern !== 'cardio') {
    return null
  }
  if (block.kind === 'sets' && block.sets === 1) {
    return block.exercise.target.metric === 'time' ? block.exercise.target.value : 0
  }
  if (block.kind === 'interval' && block.rounds === 1) {
    return block.work.metric === 'time' ? block.work.value : 0
  }
  return null
}

const isSteady = (block: RoutineBlock) => (singleCardioSeconds(block) ?? 0) >= STEADY_STEP_SECONDS

function isWarmupLike(block: RoutineBlock): boolean {
  if (singleCardioSeconds(block) !== null) {
    return true
  }
  if (block.kind !== 'sets' && block.kind !== 'circuit') {
    return false
  }
  const entries = entriesOf(block)
  return (
    blockOccurrences(block) <= 2 &&
    entries.length === blockExercises(block).length &&
    entries.every((entry) => entry.pattern === 'mobility' || warmupIds.has(entry.id))
  )
}

/** Ids of the warm-up at the start and of a cool-down, which stay as they are. */
function untouchable(blocks: RoutineBlock[]): Set<string> {
  const end = blocks.findIndex((block) => !isWarmupLike(block))
  // A routine that is all warm-up moves, such as a mobility flow, is the work itself.
  if (end < 0) {
    return new Set()
  }

  const kept = new Set(blocks.slice(0, end).map((block) => block.id))
  const last = blocks.at(-1)
  const seconds = last ? singleCardioSeconds(last) : null
  const startsWithCardio = blocks.slice(0, end).some((block) => singleCardioSeconds(block) !== null)
  if (last && seconds !== null && (startsWithCardio || seconds < STEADY_STEP_SECONDS)) {
    kept.add(last.id)
  }
  return kept
}

const isMobility = (block: RoutineBlock) => {
  const entries = entriesOf(block)
  return entries.length > 0 && entries.every((entry) => entry.pattern === 'mobility')
}

/** The first two loaded multi-joint exercises lead; without any load, the first two. */
function mainIds(blocks: RoutineBlock[], frozen: ReadonlySet<string>): Set<string> {
  const compounds = blocks
    .filter((block) => !frozen.has(block.id))
    .flatMap(blockExercises)
    .flatMap((exercise) => {
      const entry = catalogExercise(exercise.ref)
      return entry && multiJoint.has(entry.pattern) ? [{ id: exercise.id, entry }] : []
    })
  const loaded = compounds.filter(({ entry }) =>
    entry.equipment.some((item) => !equipmentPresets.none.includes(item)),
  )
  return new Set((loaded.length > 0 ? loaded : compounds).slice(0, 2).map(({ id }) => id))
}

function exerciseRole(exercise: Exercise, mains: ReadonlySet<string>): Role {
  if (mains.has(exercise.id)) {
    return 'main'
  }
  const entry = catalogExercise(exercise.ref)
  // A custom exercise says nothing about itself, so it is never treated as expendable.
  return entry && accessoryPatterns.has(entry.pattern) ? 'accessory' : 'secondary'
}

function blockRole(block: RoutineBlock, mains: ReadonlySet<string>): Role {
  const roles = blockExercises(block).map((exercise) => exerciseRole(exercise, mains))
  if (roles.includes('main')) {
    return 'main'
  }
  return roles.length > 0 && roles.every((role) => role === 'accessory') ? 'accessory' : 'secondary'
}

/** Muscles the change pushes past the limit of a session. */
function overworks(before: RoutineBlock[], after: RoutineBlock[]): boolean {
  const old = new Map(
    weeklyMuscleVolume([{ blocks: before }]).map(({ muscle, sets }) => [muscle, sets]),
  )
  return weeklyMuscleVolume([{ blocks: after }]).some(
    ({ muscle, sets }) => sets > MAX_SETS_PER_MUSCLE && sets > (old.get(muscle) ?? 0),
  )
}

const replaceBlock = (blocks: RoutineBlock[], next: RoutineBlock) =>
  blocks.map((block) => (block.id === next.id ? next : block))

/** One set of a sets block, or one round of a circuit, more or less. */
function withCount(blocks: RoutineBlock[], block: RoutineBlock, delta: 1 | -1): Step | null {
  if (block.kind !== 'sets' && block.kind !== 'circuit') {
    return null
  }
  const count = blockOccurrences(block)
  const next = editBlocks(blocks, { blockIndex: blocks.indexOf(block), sets: count + delta })
  if (next === blocks || (delta > 0 && overworks(blocks, next))) {
    return null
  }
  return {
    blocks: next,
    change: { type: block.kind === 'sets' ? 'sets' : 'rounds', delta, refs: refsOf(block) },
  }
}

function setCap(block: RoutineBlock, experience: ExperienceLevel): number {
  if (isMobility(block)) {
    return 3
  }
  const cap = experience === 'beginner' ? 3 : 4
  const core = block.kind === 'sets' && entriesOf(block)[0]?.pattern === 'core'
  return core && experience !== 'advanced' ? Math.min(cap, 3) : cap
}

function longerScheme(scheme: number[]): number[] {
  const [first = 1, second = first] = scheme
  const last = scheme.at(-1) ?? first
  const previous = scheme.at(-2) ?? last
  if (last > previous) {
    return [...scheme, last + (last - previous)]
  }
  return first > second ? [first + (first - second), ...scheme] : [...scheme, last]
}

/**
 * A block that is a unit (EMOM, ladder, AMRAP, for time, interval) changes its rounds or its time,
 * never its exercises. `amrapStep` is the change of an AMRAP's time, in seconds.
 */
function unitStep(
  blocks: RoutineBlock[],
  block: RoutineBlock,
  delta: 1 | -1,
  amrapStep: (seconds: number) => number,
): Step | null {
  const within = (value: number, min: number, max: number) =>
    delta > 0 ? value <= max : value >= min
  const refs = refsOf(block)
  let next: RoutineBlock
  let change: Adjustment = { type: 'rounds', delta, refs }

  switch (block.kind) {
    case 'emom':
      if (!within(block.rounds + delta, 2, 30)) return null
      next = { ...block, rounds: block.rounds + delta }
      break
    case 'interval':
      if (isSteady(block) || !within(block.rounds + delta, 2, 20)) return null
      next = { ...block, rounds: block.rounds + delta }
      break
    case 'forTime': {
      const rounds = block.rounds + delta
      if (!within(rounds, 1, 8)) return null
      const cap = block.timeCapSeconds
      next = {
        ...block,
        rounds,
        timeCapSeconds: cap === null ? null : Math.round((cap * rounds) / block.rounds / 30) * 30,
      }
      break
    }
    case 'ladder': {
      if (!within(block.scheme.length + delta, 3, 15)) return null
      next = {
        ...block,
        scheme: delta > 0 ? longerScheme(block.scheme) : block.scheme.slice(0, -1),
      }
      break
    }
    case 'amrap': {
      const seconds = block.durationSeconds + delta * amrapStep(block.durationSeconds)
      if (!within(seconds, 5 * 60, 30 * 60)) return null
      next = { ...block, durationSeconds: seconds }
      change = { type: 'duration', refs, from: block.durationSeconds, to: seconds }
      break
    }
    default:
      return null
  }

  const after = replaceBlock(blocks, next)
  return delta > 0 && overworks(blocks, after) ? null : { blocks: after, change }
}

function steadyStep(blocks: RoutineBlock[], block: RoutineBlock, delta: 1 | -1): Step | null {
  const seconds = singleCardioSeconds(block)
  if (seconds === null || seconds < STEADY_STEP_SECONDS) {
    return null
  }
  const to = seconds + delta * STEADY_STEP_SECONDS
  const max = blocks.length === 1 ? MAX_ONLY_STEADY_SECONDS : MAX_STEADY_SECONDS
  if (to < STEADY_STEP_SECONDS || (delta > 0 && to > max)) {
    return null
  }
  let next: RoutineBlock | null = null
  if (block.kind === 'interval') {
    next = { ...block, work: { ...block.work, value: to } }
  } else if (block.kind === 'sets') {
    const target = { ...block.exercise.target, value: to }
    next = {
      ...block,
      exercise: { ...block.exercise, target },
      // A timed window is the hold itself.
      setDurationSeconds: block.setDurationSeconds === null ? null : to,
    }
  }
  return next
    ? {
        blocks: replaceBlock(blocks, next),
        change: { type: 'duration', refs: refsOf(block), from: seconds, to },
      }
    : null
}

/** Whether a leg, a push or a pull would be lost in a routine that has all three. */
function losesRegion(before: RoutineBlock[], after: RoutineBlock[]): boolean {
  const regions = (blocks: RoutineBlock[]) =>
    new Set<Region>(
      blocks
        .flatMap(entriesOf)
        .filter((entry) => multiJoint.has(entry.pattern))
        .flatMap((entry) => regionOf(entry) ?? []),
    )
  const had = regions(before)
  const has = regions(after)
  const main = ['lower', 'push', 'pull'] as const
  return main.every((region) => had.has(region)) && !main.every((region) => has.has(region))
}

/** The last accessory goes: the whole block, or one station of a longer circuit. */
function dropAccessory(blocks: RoutineBlock[]): Step | null {
  const frozen = untouchable(blocks)
  const mains = mainIds(blocks, frozen)
  for (let index = blocks.length - 1; index >= 0; index -= 1) {
    const block = blocks[index]
    if (!block || frozen.has(block.id) || (block.kind !== 'sets' && block.kind !== 'circuit')) {
      continue
    }

    const exercises = blockExercises(block)
    const expendable = exercises.map((exercise) => exerciseRole(exercise, mains) === 'accessory')
    const station = expendable.lastIndexOf(true)
    if (station < 0) {
      continue
    }
    const whole = block.kind === 'sets' || (exercises.length <= 2 && expendable.every(Boolean))
    // A pair with work that stays is left as it is: one station alone is no circuit.
    if (!whole && exercises.length <= 2) {
      continue
    }
    const next = whole
      ? blocks.filter((item) => item !== block)
      : editBlocks(blocks, { blockIndex: index, exerciseIndex: station, remove: true })
    const left = next.some((item) => !frozen.has(item.id))
    if (next !== blocks && left && !losesRegion(blocks, next)) {
      const gone = whole ? refsOf(block) : refsOf(block).slice(station, station + 1)
      return { blocks: next, change: { type: 'removed', refs: gone } }
    }
  }
  return null
}

function first<T>(items: readonly T[], step: (item: T) => Step | null): Step | null {
  for (const item of items) {
    const result = step(item)
    if (result) {
      return result
    }
  }
  return null
}

/** Cardio first, then one accessory, sets by importance from the bottom, rounds, more accessories. */
function shorterStep(blocks: RoutineBlock[], dropped: boolean): Step | null {
  const frozen = untouchable(blocks)
  const mains = mainIds(blocks, frozen)
  const open = blocks.filter((block) => !frozen.has(block.id))
  const lessSets = (role: Role, kind: 'sets' | 'circuit') =>
    first(
      open
        .filter((block) => block.kind === kind && blockRole(block, mains) === role)
        .reverse()
        .sort((a, b) => blockOccurrences(b) - blockOccurrences(a)),
      (block) =>
        blockOccurrences(block) > 2 && !isMobility(block) ? withCount(blocks, block, -1) : null,
    )

  return (
    first(open, (block) => steadyStep(blocks, block, -1)) ??
    (dropped ? null : dropAccessory(blocks)) ??
    lessSets('accessory', 'sets') ??
    lessSets('accessory', 'circuit') ??
    lessSets('secondary', 'sets') ??
    lessSets('main', 'sets') ??
    lessSets('secondary', 'circuit') ??
    lessSets('main', 'circuit') ??
    // Mobility flows may go down to one round.
    first(
      open.filter((block) => block.kind === 'circuit' && isMobility(block)),
      (block) => (blockOccurrences(block) > 1 ? withCount(blocks, block, -1) : null),
    ) ??
    first([...open].reverse(), (block) => unitStep(blocks, block, -1, () => 60)) ??
    dropAccessory(blocks)
  )
}

/** One accessory for the muscle the routine trains least, picked as the generator would. */
function addExercise(blocks: RoutineBlock[], options: GeneratorOptions): Step | null {
  const frozen = untouchable(blocks)
  const open = blocks.filter((block) => !frozen.has(block.id))
  const strength = open.filter(
    (block) => block.kind === 'sets' && entriesOf(block).some((e) => multiJoint.has(e.pattern)),
  )
  const count = open
    .filter((block) => !isSteady(block))
    .reduce((sum, block) => sum + refsOf(block).length, 0)
  if (strength.length === 0 || count >= maxExercises(options.experience)) {
    return null
  }

  const used = new Set(blocks.flatMap(entriesOf).map((entry) => entry.id))
  const volume = new Map(weeklyMuscleVolume([{ blocks }]).map(({ muscle, sets }) => [muscle, sets]))
  // Only muscles the routine is already about, so a push day stays a push day.
  const muscles = [
    ...new Set<MuscleId>(
      open
        .flatMap(entriesOf)
        .flatMap((entry) => muscleWork(entry))
        .filter(({ level }) => level >= 2)
        .map(({ muscle }) => muscle),
    ),
  ]
    // The squats and lunges that train them are enough; a coach would not add them first.
    .filter((muscle) => muscle !== 'adductors')
    .sort((a, b) => (volume.get(a) ?? 0) - (volume.get(b) ?? 0))

  const similar = [...used].flatMap((id) => {
    const entry = exerciseCatalogById.get(id)
    return entry?.pattern === 'isolation' ? alternativeExercises(entry).map((e) => e.id) : []
  })
  const seed = hashString([...used].join())
  const context = {
    seed,
    t: (key: string) => key,
    language: 'en',
    favoriteKeys: [],
    performedCatalogIds: [],
    useLibrary: false,
  }

  for (const muscle of muscles) {
    // Trunk muscles are trained by core work, the rest by isolating them.
    const core = muscle === 'abs' || muscle === 'obliques'
    const exercise = pickExercise(
      {
        patterns: [core ? 'core' : 'isolation'],
        focus: [muscle],
        role: 'accessory',
        optional: true,
        exceptIds: [...used, ...similar, ...drillIds, ...skillLiftIds],
      },
      options,
      context,
      createRng(seed),
      used,
      [],
    )
    if (
      !exercise ||
      used.has(exercise.id) ||
      !muscleWork(exercise).some((work) => work.muscle === muscle && work.level >= 2)
    ) {
      continue
    }
    const source = setsBlock(exercise, 'accessory', options)
    if (source.kind !== 'sets') {
      continue
    }
    // After the last strength work, before a finisher or cardio.
    const at = blocks.reduce(
      (last, block, index) =>
        !frozen.has(block.id) &&
        (block.kind === 'sets' || block.kind === 'circuit') &&
        !isSteady(block)
          ? index + 1
          : last,
      blocks.length,
    )
    for (let sets = Math.min(3, Math.max(2, source.sets)); sets >= 2; sets -= 1) {
      const block = toRoutineBlock({ ...source, sets })
      const next = [...blocks.slice(0, at), block, ...blocks.slice(at)]
      if (!overworks(blocks, next)) {
        return { blocks: next, change: { type: 'added', refs: refsOf(block) } }
      }
    }
  }
  return null
}

/** Sets before rounds, rounds before a new exercise, easy cardio last. */
function longerStep(
  blocks: RoutineBlock[],
  options: GeneratorOptions | null,
  given: Map<string, number>,
): Step | null {
  const experience = options?.experience ?? 'intermediate'
  const frozen = untouchable(blocks)
  const mains = mainIds(blocks, frozen)
  const open = blocks.filter((block) => !frozen.has(block.id) && !isSteady(block))
  const more = (kind: 'sets' | 'circuit') =>
    first(
      open
        .filter((block) => block.kind === kind)
        .sort(
          (a, b) =>
            (given.get(a.id) ?? 0) - (given.get(b.id) ?? 0) ||
            roleRank[blockRole(b, mains)] - roleRank[blockRole(a, mains)],
        ),
      (block) => {
        if (blockOccurrences(block) >= setCap(block, experience)) {
          return null
        }
        const step = withCount(blocks, block, 1)
        if (step) {
          given.set(block.id, (given.get(block.id) ?? 0) + 1)
        }
        return step
      },
    )

  return (
    more('sets') ??
    more('circuit') ??
    first(open, (block) => unitStep(blocks, block, 1, () => 60)) ??
    (options ? addExercise(blocks, options) : null) ??
    first(
      blocks.filter((block) => !frozen.has(block.id)),
      (block) => steadyStep(blocks, block, 1),
    )
  )
}

/** Applies steps until the time is reached, and returns the closest state that moved enough. */
function adjustTime(
  blocks: RoutineBlock[],
  direction: 'shorter' | 'longer',
  options: GeneratorOptions | null,
): AdjustResult | null {
  const sign = direction === 'shorter' ? -1 : 1
  const start = routineEstimatedSeconds({ blocks })
  const target = start + sign * TIME_STEP_SECONDS
  const changes: Adjustment[] = []
  const given = new Map<string, number>()
  let current = blocks
  let dropped = false
  let best: (AdjustResult & { miss: number }) | null = null

  for (;;) {
    const step: Step | null =
      direction === 'shorter' ? shorterStep(current, dropped) : longerStep(current, options, given)
    if (!step) {
      break
    }
    current = step.blocks
    dropped ||= step.change.type === 'removed'
    changes.push(step.change)

    const seconds = routineEstimatedSeconds({ blocks: current })
    const miss = Math.abs(seconds - target)
    if (sign * (seconds - start) >= MIN_TIME_CHANGE_SECONDS && (!best || miss < best.miss)) {
      best = { blocks: current, changes: [...changes], miss }
    }
    if (sign * (seconds - target) >= 0) {
      break
    }
  }

  return best ? { blocks: best.blocks, changes: best.changes } : null
}

/** The next amount of a target one step up or down, or null at the end of its range. */
function nextAmount(exercise: Exercise, delta: 1 | -1): number | null {
  const { metric, value } = exercise.target
  if (metric === 'reps') {
    // Always the full step: nobody notices one rep.
    const next = value + delta * REP_STEP
    return next >= MIN_REPS && next <= MAX_REPS ? next : null
  }

  const usual = catalogExercise(exercise.ref)?.defaultValue ?? 40
  const unit = metric === 'calories' ? 1 : metric === 'time' && value >= 300 ? 60 : 5
  const round = (amount: number) => Math.round(amount / unit) * unit
  const scaled = round(value * (1 + delta * AMOUNT_SHARE))
  const next =
    delta > 0
      ? Math.min(scaled, round(Math.max(60, usual * 1.5)))
      : Math.max(scaled, round(usual / 2), 1)
  return delta * (next - value) > 0 ? next : null
}

/** An alternative of the same movement one level up or down that the answers allow. */
function variation(
  blocks: RoutineBlock[],
  exercise: Exercise,
  delta: 1 | -1,
  options: GeneratorOptions | null,
): CatalogExercise | null {
  const current = catalogExercise(exercise.ref)
  // A rename is the user's own name for it, which a swap would lose.
  if (!current || (exercise.ref.source === 'catalog' && exercise.ref.name)) {
    return null
  }
  const taken = blocks.flatMap(entriesOf)
  const atHand = new Set<EquipmentId>([
    ...equipmentPresets.none,
    ...taken.flatMap((entry) => entry.equipment),
    ...blocks.flatMap(blockExercises).flatMap(exerciseEquipment),
  ])
  const suits = (entry: CatalogExercise) =>
    entry.pattern === current.pattern &&
    entry.metric === exercise.target.metric &&
    entry.level === current.level + delta &&
    !taken.some((other) => other.id === entry.id) &&
    !drillIds.includes(entry.id) &&
    !standInIds.includes(entry.id) &&
    (!explosiveIds.has(entry.id) || explosiveIds.has(current.id)) &&
    (options
      ? swapFitsOptions(current, entry, options)
      : // Nobody said they are advanced.
        entry.level <= 2 && entry.equipment.every((item) => atHand.has(item)))
  const distance = (entry: CatalogExercise) =>
    entry.equipment.join() === current.equipment.join() ? 0 : 1
  // Stable: ties keep the order of the catalog, closest first.
  return (
    alternativeExercises(current)
      .filter(suits)
      .sort((a, b) => distance(a) - distance(b))[0] ?? null
  )
}

type Target = { block: RoutineBlock; exercise: Exercise; index: number; role: Role }

/**
 * One step of effort: a set, else two reps (or a fifth of the time or distance), else a variation.
 * It works on the multi-joint work, and on everything when a routine has none. Blocks in `done` had
 * their turn in this press, and only the first step of a press may change a unit block.
 */
function effortStep(
  blocks: RoutineBlock[],
  delta: 1 | -1,
  options: GeneratorOptions | null,
  done: ReadonlySet<string>,
): Step | null {
  const experience = options?.experience ?? 'intermediate'
  const frozen = untouchable(blocks)
  const mains = mainIds(blocks, frozen)
  const all: Target[] = blocks
    .filter((block) => !frozen.has(block.id) && (block.kind === 'sets' || block.kind === 'circuit'))
    .flatMap((block) =>
      blockExercises(block).map((exercise, index) => ({
        block,
        exercise,
        index,
        role: exerciseRole(exercise, mains),
      })),
    )
  const compound = all.filter(({ exercise }) => {
    const entry = catalogExercise(exercise.ref)
    return entry ? multiJoint.has(entry.pattern) : false
  })
  const work = (compound.length > 0 ? compound : all)
    .filter(({ block }) => !done.has(block.id))
    .sort(
      (a, b) =>
        roleRank[b.role] - roleRank[a.role] ||
        delta * (blockOccurrences(a.block) - blockOccurrences(b.block)),
    )

  const sets = first(work, ({ block, exercise }) => {
    const count = blockOccurrences(block)
    const allowed = delta > 0 ? count < setCap(block, experience) : count > 2
    if (!allowed || singleCardioSeconds(block) !== null) {
      return null
    }
    // A station of a circuit is only worth naming with the others: the round holds them all.
    const step = withCount(blocks, block, delta)
    return step && block.kind === 'sets'
      ? { ...step, change: { type: 'sets', delta, refs: [exercise.ref] } }
      : step
  })

  return (
    sets ??
    first(work, ({ block, exercise, index }) => {
      const value = nextAmount(exercise, delta)
      if (value === null) {
        return null
      }
      const next = editBlocks(blocks, {
        blockIndex: blocks.indexOf(block),
        exerciseIndex: index,
        value,
      })
      return next === blocks
        ? null
        : {
            blocks: next,
            change: {
              type: 'amount',
              refs: [exercise.ref],
              metric: exercise.target.metric,
              from: exercise.target.value,
              to: value,
            },
          }
    }) ??
    first(work, ({ block, exercise, index }) => {
      const entry = variation(blocks, exercise, delta, options)
      if (!entry) {
        return null
      }
      const next = editBlocks(blocks, {
        blockIndex: blocks.indexOf(block),
        exerciseIndex: index,
        exerciseId: entry.id,
      })
      // The amount grew on the easier exercise: the harder one starts low again.
      const start =
        exercise.target.metric === 'reps' ? HARDER_START_REPS : (entry.defaultValue ?? Infinity)
      const eased =
        delta > 0 && exercise.target.value > start
          ? editBlocks(next, {
              blockIndex: blocks.indexOf(block),
              exerciseIndex: index,
              value: start,
            })
          : next
      return {
        blocks: eased,
        change: { type: 'swap', from: exercise.ref, to: catalogExerciseRef(entry.id) },
      }
    }) ??
    first(done.size > 0 ? [] : blocks.filter((block) => !frozen.has(block.id)), (block) =>
      unitStep(blocks, block, delta, (seconds) =>
        Math.max(60, Math.round((seconds * AMOUNT_SHARE) / 60) * 60),
      ),
    )
  )
}

/**
 * The blocks one press shorter, longer, easier or harder, with what changed; null when nothing can.
 * Ids of the blocks that stay are kept, and weights are only cleared where a swap clears them.
 */
export function adjustRoutine(
  blocks: RoutineBlock[],
  direction: AdjustDirection,
  options: GeneratorOptions | null,
): AdjustResult | null {
  if (direction === 'shorter' || direction === 'longer') {
    return adjustTime(blocks, direction, options)
  }

  const done = new Set<string>()
  const changes: Adjustment[] = []
  let current = blocks
  while (changes.length < EXERCISES_PER_PRESS) {
    const step = effortStep(current, direction === 'harder' ? 1 : -1, options, done)
    if (!step) {
      break
    }
    const before = current
    step.blocks.filter((block) => !before.includes(block)).forEach(({ id }) => done.add(id))
    changes.push(step.change)
    current = step.blocks
  }
  return changes.length > 0 ? { blocks: current, changes } : null
}

/**
 * Exercises with nothing left to add but load, that a light dumbbell would make harder. It is only
 * advice: the app never guesses a weight.
 */
export function dumbbellHints(
  blocks: RoutineBlock[],
  options: GeneratorOptions | null,
  missing: readonly EquipmentId[] = [],
): ExerciseRef[] {
  const atHand = options
    ? options.equipment.includes('dumbbell')
    : blocks.flatMap(blockExercises).some((item) => exerciseEquipment(item).includes('dumbbell'))
  if (!atHand || missing.includes('dumbbell')) {
    return []
  }

  const experience = options?.experience ?? 'intermediate'
  const frozen = untouchable(blocks)
  const hints = new Map<string, ExerciseRef>()
  for (const block of blocks) {
    if (
      frozen.has(block.id) ||
      (block.kind !== 'sets' && block.kind !== 'circuit') ||
      blockOccurrences(block) < setCap(block, experience)
    ) {
      continue
    }
    for (const exercise of blockExercises(block)) {
      const entry = catalogExercise(exercise.ref)
      if (
        entry?.optionalEquipment?.includes('dumbbell') &&
        !explosiveIds.has(entry.id) &&
        exercise.target.weightKg === null &&
        nextAmount(exercise, 1) === null &&
        variation(blocks, exercise, 1, options) === null
      ) {
        hints.set(entry.id, exercise.ref)
      }
    }
  }
  return [...hints.values()]
}
