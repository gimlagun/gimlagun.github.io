import {
  exerciseAlternativeGroups,
  exerciseCatalog,
  exerciseCatalogById,
  muscleWork,
  type CatalogExercise,
  type EquipmentId,
  type MuscleId,
} from '@/data/exercises'
import {
  equipmentPresets,
  stillHoldIds,
  pulldownGear,
  type DayTemplate,
  type Slot,
  type SlotRole,
} from '@/data/planTemplates'
import { MIN_BLOCK_LEAD_IN_SECONDS } from '@/lib/blockFlow'
import type { Block } from '@/lib/blockModel'
import { routineEstimate } from '@/lib/timeEstimate'
import { estimatedMinutes } from '@/lib/format'
import {
  blockExerciseIds,
  finisherBlock,
  fitDay,
  intervalExerciseId,
  isSkipped,
  pickExercise,
  pickSteadyCardio,
  sessionBudgetSeconds,
  setsBlock,
  toRoutineBlock,
  workIds,
  type BuiltEntry,
  type ExperienceLevel,
  type GeneratorContext,
  type GeneratorGoal,
  type GeneratorNote,
  type GeneratorOptions,
} from '@/lib/planGenerator'
import type { PlanSourceBlock } from '@/lib/planSource'
import { weeklyMuscleVolume } from '@/lib/planVolume'
import type { Rng } from '@/lib/random'

/** Below this share of the budget a session is worth filling, or owning up to. */
export const FILL_TARGET = 0.85
/** The reasons for this and the other limits are in docs/routine-generator.md, "Quality". */
export const MAX_SETS_PER_MUSCLE = 10
const CARDIO_STEP_SECONDS = 5 * 60
const MAX_CARDIO_SECONDS = 20 * 60

/** More exercises than this is more to learn and set up than to gain. */
export function maxExercises(experience: ExperienceLevel): number {
  return experience === 'beginner' ? 6 : 8
}

export type Region = 'lower' | 'push' | 'pull' | 'core'

const muscleRegions: Partial<Record<MuscleId, Region>> = {
  chest: 'push',
  'front-delts': 'push',
  'side-delts': 'push',
  triceps: 'push',
  lats: 'pull',
  'upper-back': 'pull',
  'rear-delts': 'pull',
  biceps: 'pull',
  glutes: 'lower',
  quads: 'lower',
  hamstrings: 'lower',
  adductors: 'lower',
  calves: 'lower',
  abs: 'core',
  obliques: 'core',
}

/** The part of the body an exercise is for; null when it says nothing about the day. */
export function regionOf(entry: CatalogExercise): Region | null {
  switch (entry.pattern) {
    case 'squat':
    case 'lunge':
    case 'hinge':
      return 'lower'
    case 'h-push':
    case 'v-push':
      return 'push'
    case 'h-pull':
    case 'v-pull':
      return 'pull'
    case 'core':
    case 'carry':
      return 'core'
    case 'isolation': {
      const [top] = muscleWork(entry).sort((a, b) => b.level - a.level)
      return (top && muscleRegions[top.muscle]) ?? null
    }
    default:
      return null
  }
}

/** Gear one person cannot hold two of in a busy gym. */
const heavyStations: readonly EquipmentId[] = ['barbell', 'cable', 'machine']
/** Fine among themselves (dumbbells share a bench), but a second place next to a heavy station. */
const otherStations: readonly EquipmentId[] = ['bench', 'pull-up-bar', 'parallel-bars']

function holdsTwoStations(a: CatalogExercise, b: CatalogExercise): boolean {
  const heavy = (entry: CatalogExercise) =>
    entry.equipment.some((item) => heavyStations.includes(item))
  const station = (entry: CatalogExercise) =>
    heavy(entry) || entry.equipment.some((item) => otherStations.includes(item))
  return (heavy(a) && station(b)) || (heavy(b) && station(a))
}

/** What a circuit leaves alone: gear that cannot be held between rounds, and carries. */
export const circuitExceptIds = exerciseCatalog
  .filter(
    (entry) =>
      entry.pattern === 'carry' || entry.equipment.some((item) => heavyStations.includes(item)),
  )
  .map((entry) => entry.id)

export type PairCandidate = { id: string; role: SlotRole }

/** Whether two exercises can share their rest: opposite movements, reachable by one person. */
export function canPair(
  first: PairCandidate,
  second: PairCandidate,
  goal: GeneratorGoal,
  experience: ExperienceLevel,
): boolean {
  const a = exerciseCatalogById.get(first.id)
  const b = exerciseCatalogById.get(second.id)
  if (!a || !b || a.id === b.id || holdsTwoStations(a, b)) {
    return false
  }
  if (experience === 'beginner' && (first.role !== 'accessory' || second.role !== 'accessory')) {
    return false
  }
  if (goal === 'strength' && (first.role === 'main' || second.role === 'main')) {
    return false
  }
  // Carries tax the grip and need floor space, so they stay on their own.
  if (a.pattern === 'carry' || b.pattern === 'carry') {
    return false
  }

  const trained = new Set(
    muscleWork(a).flatMap(({ muscle, level }) => (level >= 2 ? [muscle] : [])),
  )
  if (muscleWork(b).some(({ muscle, level }) => level >= 2 && trained.has(muscle))) {
    return false
  }

  const opposite = (x: CatalogExercise, y: CatalogExercise, yRole: SlotRole) => {
    const from = regionOf(x)
    const to = regionOf(y)
    return (
      (from === 'push' && to === 'pull') ||
      (from === 'lower' && to === 'core') ||
      (from === 'lower' && (to === 'push' || to === 'pull') && yRole === 'accessory')
    )
  }
  return opposite(a, b, second.role) || opposite(b, a, first.role)
}

export type FitInput = {
  template: DayTemplate
  /** The untrimmed blocks of the day, as `buildDayEntries` returns them. */
  entries: BuiltEntry[]
  options: GeneratorOptions
  context: GeneratorContext
  rng: Rng
  /** Exercises already taken; additions are added to it. */
  used: Set<string>
  notes: GeneratorNote[]
  /** Easy cardio to keep time for at the end. Missing means none. */
  cardioSeconds?: number
}

const roleRank: Record<SlotRole, number> = { main: 2, secondary: 1, accessory: 0 }

/** Warm-up, balance, power, main, secondary, accessories, finisher, cardio. */
function position(entry: BuiltEntry): number {
  switch (entry.kind) {
    case 'warmup':
      return 0
    case 'balance':
      return 1
    case 'power':
      return 2
    case 'slot':
      return 5 - roleRank[entry.role ?? 'accessory']
    case 'finisher':
      return 6
    default:
      return 7
  }
}

function inOrder(entries: readonly BuiltEntry[]): BuiltEntry[] {
  return [...entries].sort((a, b) => position(a) - position(b))
}

/**
 * Time and volume of a list of entries. Blocks are converted once, as fitting asks often, so a
 * meter must not outlive a change made to a block in place.
 */
function createMeter() {
  const converted = new WeakMap<PlanSourceBlock, Block>()
  const blocks = (entries: readonly BuiltEntry[]) =>
    entries.map(({ block }) => {
      let built = converted.get(block)
      if (!built) {
        built = toRoutineBlock(block)
        converted.set(block, built)
      }
      return built
    })

  return {
    seconds: (entries: readonly BuiltEntry[]) => routineEstimate(blocks(entries)),
    volume: (entries: readonly BuiltEntry[]) => weeklyMuscleVolume([{ blocks: blocks(entries) }]),
  }
}

type Meter = ReturnType<typeof createMeter>

/** Muscles an addition would push past the session limit. */
function overworks(meter: Meter, before: BuiltEntry[], after: BuiltEntry[]): boolean {
  const old = new Map(meter.volume(before).map(({ muscle, sets }) => [muscle, sets]))
  return meter
    .volume(after)
    .some(({ muscle, sets }) => sets > MAX_SETS_PER_MUSCLE && sets > (old.get(muscle) ?? 0))
}

/** Easy cardio and balance are left out of the count: there is nothing to learn or set up. */
function exerciseCount(entries: readonly BuiltEntry[]): number {
  return entries
    .filter(
      (entry) => entry.kind !== 'warmup' && entry.kind !== 'balance' && entry.kind !== 'steady',
    )
    .reduce((sum, { block }) => sum + blockExerciseIds(block).length, 0)
}

function setCount(block: PlanSourceBlock): number | null {
  return block.kind === 'sets' ? block.sets : block.kind === 'circuit' ? block.rounds : null
}

function withSetCount(entry: BuiltEntry, count: number): BuiltEntry {
  const { block } = entry
  if (block.kind === 'sets') {
    return { ...entry, block: { ...block, sets: count } }
  }
  return block.kind === 'circuit' ? { ...entry, block: { ...block, rounds: count } } : entry
}

/** A big template at advanced level can pass the muscle limit before anything is added. */
function capVolume(entries: BuiltEntry[], meter: Meter): BuiltEntry[] {
  let current = entries
  for (;;) {
    const over = meter.volume(current).find(({ sets }) => sets > MAX_SETS_PER_MUSCLE)
    if (!over) {
      return current
    }
    const trains = (entry: BuiltEntry) =>
      entry.kind === 'slot' &&
      blockExerciseIds(entry.block).some((id) => {
        const exercise = exerciseCatalogById.get(id)
        return exercise && muscleWork(exercise).some((w) => w.muscle === over.muscle && w.level > 1)
      })
    // Least important first; among equals, the later one.
    const byImportance = current
      .filter(trains)
      .reverse()
      .sort((a, b) => position(b) - position(a))
    const reducible = byImportance.find((entry) => (setCount(entry.block) ?? 0) > 2)
    if (reducible) {
      const lower = withSetCount(reducible, (setCount(reducible.block) ?? 0) - 1)
      current = current.map((entry) => (entry === reducible ? lower : entry))
    } else {
      const drop = byImportance.find((entry) => entry.role === 'accessory')
      if (!drop) {
        return current
      }
      current = current.filter((entry) => entry !== drop)
    }
  }
}

function pairBlock(first: BuiltEntry, second: BuiltEntry): BuiltEntry | null {
  const a = first.block
  const b = second.block
  if (a.kind !== 'sets' || b.kind !== 'sets') {
    return null
  }
  const rounds = Math.min(a.sets, b.sets)
  // A wider gap would silently drop sets, and one round is no superset.
  if (Math.abs(a.sets - b.sets) > 1 || rounds < 2) {
    return null
  }
  const station = ({ exercise, reps, seconds, meters, calories }: typeof a) => ({
    exercise,
    reps,
    seconds,
    meters,
    calories,
  })

  return {
    kind: 'slot',
    role: first.role,
    keep: first.keep || second.keep,
    block: {
      kind: 'circuit',
      rounds,
      restBetweenRoundsSeconds: Math.max(a.restSeconds ?? 0, b.restSeconds ?? 0),
      exercises: [station(a), station(b)],
    },
  }
}

/** Pairs one couple at a time, the least important first, until the day fits. */
function pairToFit(
  entries: BuiltEntry[],
  budget: number,
  options: GeneratorOptions,
  meter: Meter,
): BuiltEntry[] {
  let current = entries
  let seconds = meter.seconds(current)

  while (seconds > budget) {
    const singles = current.flatMap((entry, index) =>
      entry.kind === 'slot' && entry.block.kind === 'sets' ? [{ entry, index }] : [],
    )
    const couples = singles.flatMap((first, at) =>
      singles.slice(at + 1).flatMap((second) => {
        const candidate = ({ entry }: typeof first): PairCandidate => ({
          id: blockExerciseIds(entry.block)[0] ?? '',
          role: entry.role ?? 'accessory',
        })
        const a = candidate(first)
        const b = candidate(second)
        if (!canPair(a, b, options.goal, options.experience)) {
          return []
        }
        const [lead, follow] =
          roleRank[b.role] > roleRank[a.role] ? [second, first] : [first, second]
        const pair = pairBlock(lead.entry, follow.entry)
        if (!pair) {
          return []
        }
        const next = inOrder(
          current.flatMap((entry) =>
            entry === follow.entry ? [] : [entry === lead.entry ? pair : entry],
          ),
        )
        const took = meter.seconds(next)
        if (took >= seconds) {
          return []
        }
        // Main lifts come last: they are paired only when no other couple is left.
        const mains = [a, b].filter((item) => item.role === 'main').length
        const importance = mains * 100 + (roleRank[a.role] + roleRank[b.role]) * 10
        return [{ next, took, importance, late: first.index + second.index }]
      }),
    )
    const [best] = couples.sort((a, b) => a.importance - b.importance || b.late - a.late)
    if (!best) {
      break
    }
    current = best.next
    seconds = best.took
  }

  return current
}

const regionSlots: Record<'lower' | 'push' | 'pull', Slot> = {
  lower: { patterns: ['squat', 'hinge', 'lunge'], role: 'secondary' },
  push: { patterns: ['h-push', 'v-push'], role: 'secondary' },
  pull: { patterns: ['h-pull', 'v-pull'], role: 'secondary' },
}

/** Whether the entry has a multi-joint exercise for the region. */
function covers(entry: BuiltEntry, region: Region): boolean {
  return (
    entry.kind === 'slot' &&
    blockExerciseIds(entry.block).some((id) => {
      const exercise = exerciseCatalogById.get(id)
      return exercise && exercise.pattern !== 'isolation' && regionOf(exercise) === region
    })
  )
}

/** Opens the day's circuit with one more exercise, so that it is never among the ones given up. */
function withStation(entries: BuiltEntry[], source: PlanSourceBlock): BuiltEntry[] {
  return entries.map((entry) => {
    const { block } = entry
    if (entry.kind !== 'slot' || block.kind !== 'circuit' || source.kind !== 'sets') {
      return entry
    }
    const { exercise, reps, seconds, meters, calories } = source
    const station = { exercise, reps, seconds, meters, calories }
    return { ...entry, block: { ...block, exercises: [station, ...block.exercises] } }
  })
}

/**
 * A full-body template asks for one direction of each movement. When the answers leave none of
 * it, the other direction stands in.
 */
function completeRegions(input: FitInput): BuiltEntry[] {
  const { template, options, context, rng, used, notes } = input
  let entries = input.entries
  if (!template.fullBody) {
    return entries
  }

  for (const region of ['lower', 'push', 'pull'] as const) {
    if (entries.some((entry) => covers(entry, region))) {
      continue
    }
    const { role } = regionSlots[region]
    const slot = {
      ...regionSlots[region],
      optional: true,
      exceptIds: [...used, ...drillIds],
      lastResortIds: lastResortIds(role, options),
    }
    const exercise = pickExercise(slot, options, context, rng, used, notes, workIds(entries))
    if (exercise) {
      used.add(exercise.id)
      const block = setsBlock(exercise, slot.role, options)
      entries =
        template.style === 'circuit'
          ? withStation(entries, block)
          : [...entries, { kind: 'slot', role: slot.role, block }]
    }
  }

  return entries
}

/**
 * `fitDay` never removes a main slot, so the only leg, push or pull exercise of a full-body day
 * counts as main while it trims.
 */
function trimKeepingRegions(
  entries: BuiltEntry[],
  template: DayTemplate,
  budget: number,
  notes: GeneratorNote[],
): BuiltEntry[] {
  const promoted: [BuiltEntry, SlotRole | undefined][] = []
  if (template.fullBody) {
    for (const region of ['lower', 'push', 'pull'] as const) {
      const holders = entries.filter((entry) => covers(entry, region))
      const [first] = holders
      if (first && !holders.some((entry) => entry.role === 'main')) {
        promoted.push([first, first.role])
        first.role = 'main'
      }
    }
  }

  // fitDay lowers set counts in place.
  const fitted = fitDay(entries, budget, notes)
  for (const [entry, role] of promoted) {
    entry.role = role
  }
  return fitted
}

/** Shoulder-blade drills: good warm-ups, too light to be an added working exercise. */
export const drillIds = ['scapular-push-up', 'scapular-pull-up']

/*
 * Good exercises that make a poor lead lift, or a poor pick of any kind while there is another:
 * docs/routine-generator.md, "Quality".
 */
const poorLeadIds = [
  ...drillIds,
  ...stillHoldIds,
  'pike-hold',
  'renegade-row',
  'bird-dog-row',
  'towel-floor-pulldown',
  'reverse-snow-angel',
  'prone-row',
  'wall-sit',
  'band-squat',
  'thruster',
  'lunge-to-press',
  'kettlebell-clean',
  'bench-dip',
  'hindu-push-up',
  'pseudo-planche-push-up',
  'shrimp-squat',
]
const poorAccessoryIds = [...drillIds, 'cuban-press', 'crab-walk']

/** Nothing here adds weight to an exercise. */
const unloadedGear: readonly EquipmentId[] = [...equipmentPresets.none, 'door']
/** What needs no more than this loads too little to lead a strength or muscle routine. */
const unloadedIds = exerciseCatalog
  .filter((entry) => entry.equipment.every((item) => unloadedGear.includes(item)))
  .map((entry) => entry.id)
// These two need a bench, but load no more than the others.
/** Fine without weight, but done with dumbbells by whoever has them. */
const dumbbellLungeIds = ['reverse-lunge', 'lateral-lunge']
const poorHeavyLeadIds = [...poorLeadIds, ...unloadedIds, 'incline-push-up', 'decline-push-up']

/**
 * The exercises a slot of a one-day routine draws only when nothing else is left. A station of a
 * conditioning circuit leads nothing, so thrusters and the like suit it.
 */
export function lastResortIds(
  role: SlotRole,
  { goal, equipment }: Pick<GeneratorOptions, 'goal' | 'equipment'>,
): string[] {
  if (goal === 'conditioning') {
    return drillIds
  }
  if (role === 'accessory') {
    return poorAccessoryIds
  }
  // With nothing to load, putting every exercise last would say nothing about which is better.
  const canLoad = equipment.some((item) => !unloadedGear.includes(item))
  if (!canLoad || (goal !== 'strength' && goal !== 'muscle')) {
    // Next to a door the towel is as good, so the two take turns.
    return equipment.some((item) => pulldownGear.includes(item))
      ? poorLeadIds
      : poorLeadIds.filter((id) => id !== 'towel-floor-pulldown')
  }
  return equipment.includes('dumbbell')
    ? poorHeavyLeadIds.filter((id) => !dumbbellLungeIds.includes(id))
    : poorHeavyLeadIds
}

/** Arm lifts face down on the floor. They feel alike, so a session has two at most. */
const proneLiftIds = ['prone-row', 'reverse-snow-angel', 'y-t-w-raise']

/** The other face-down lifts once two are in, except the starred ones. */
function spareProneLifts(taken: ReadonlySet<string>, favorites: readonly string[]): string[] {
  return proneLiftIds.filter((id) => taken.has(id)).length < 2
    ? []
    : proneLiftIds.filter((id) => !favorites.includes(id))
}

/** Variations of the isolation exercises already in, such as a second lateral raise. */
function sameIsolation(taken: ReadonlySet<string>): string[] {
  return exerciseAlternativeGroups
    .filter((group) =>
      group.some((id) => taken.has(id) && exerciseCatalogById.get(id)?.pattern === 'isolation'),
    )
    .flat()
}

/** Adds one thing at a time while the session is under the target, within every limit. */
function grow(
  input: FitInput,
  fitted: BuiltEntry[],
  removed: BuiltEntry[],
  budget: number,
): BuiltEntry[] {
  const meter = createMeter()
  const { template, options, context, rng, used, notes } = input
  const flow = template.style === 'flow'
  const circuit = template.style === 'circuit'
  const beginner = options.experience === 'beginner'
  let current = fitted

  const fits = (next: BuiltEntry[]) =>
    meter.seconds(next) <= budget &&
    !overworks(meter, current, next) &&
    // A mobility flow is one easy circuit; the count is about working exercises.
    (flow ||
      exerciseCount(next) <= Math.max(maxExercises(options.experience), exerciseCount(current)))

  /** An addition is tried with its sets, then with fewer, down to two. */
  const addWithSets = (entry: BuiltEntry): BuiltEntry[] | null => {
    for (let sets = Math.max(2, setCount(entry.block) ?? 2); sets >= 2; sets -= 1) {
      const next = inOrder([...current, withSetCount(entry, sets)])
      if (fits(next)) {
        return next
      }
    }
    return null
  }

  // What trimming took out goes back first, when there is room after all.
  const back = [...removed]
  const extras = flow || circuit ? [] : [...(template.extras ?? [])]
  const addExercise = (): BuiltEntry[] | null => {
    let entry: BuiltEntry | undefined
    while ((entry = back.shift())) {
      const next = addWithSets(entry)
      if (next) {
        return next
      }
    }
    let slot: Slot | undefined
    while ((slot = extras.shift())) {
      const except = [
        ...(slot.exceptIds ?? []),
        ...used,
        ...drillIds,
        ...sameIsolation(used),
        ...spareProneLifts(used, context.favoriteKeys),
      ]
      const open = {
        ...slot,
        optional: true,
        exceptIds: except,
        lastResortIds: lastResortIds(slot.role, options),
      }
      const exercise = pickExercise(open, options, context, rng, used, notes, workIds(current))
      // A skill lift is no bonus, unless the user starred it.
      if (!exercise || isSkipped(exercise, options, context)) {
        continue
      }
      const block = setsBlock(exercise, slot.role, options)
      const next = addWithSets({ kind: 'slot', role: slot.role, block })
      if (next) {
        used.add(exercise.id)
        return next
      }
    }
    return null
  }

  /** The caps only stop growth: a lift prescribed with more sets keeps them. */
  const setCap = (entry: BuiltEntry): number => {
    if (flow) {
      return 3
    }
    const cap = beginner ? 3 : 4
    const core =
      !circuit &&
      blockExerciseIds(entry.block).some((id) => exerciseCatalogById.get(id)?.pattern === 'core')
    return core ? Math.min(cap, options.experience === 'advanced' ? 4 : 3) : cap
  }

  // Sets given to each exercise so far, so they spread before anyone gets a second one.
  const given = new Map<string, number>()
  const givenTo = (entry: BuiltEntry) => given.get(blockExerciseIds(entry.block).join()) ?? 0
  const addSet = (below = Infinity): BuiltEntry[] | null => {
    const open = current
      .filter(
        (entry) =>
          entry.kind === 'slot' && (setCount(entry.block) ?? 0) < Math.min(below, setCap(entry)),
      )
      .sort((a, b) => givenTo(a) - givenTo(b) || position(a) - position(b))
    for (const entry of open) {
      const more = withSetCount(entry, (setCount(entry.block) ?? 0) + 1)
      const next = current.map((item) => (item === entry ? more : item))
      if (fits(next)) {
        given.set(blockExerciseIds(entry.block).join(), givenTo(entry) + 1)
        return next
      }
    }
    return null
  }

  const addFinisher = (): BuiltEntry[] | null => {
    if (
      options.goal !== 'fitness' ||
      flow ||
      circuit ||
      ['lower', 'lower-b', 'core'].includes(template.key) ||
      current.some((entry) => entry.kind === 'finisher')
    ) {
      return null
    }
    const taken = new Set([...used, ...current.flatMap(({ block }) => blockExerciseIds(block))])
    const block = finisherBlock(options, rng, taken)
    if (!block) {
      return null
    }
    const next = inOrder([...current, { kind: 'finisher', block }])
    if (!fits(next)) {
      return null
    }
    blockExerciseIds(block).forEach((id) => used.add(id))
    return next
  }

  const maxCardio = template.steady
    ? template.steady[beginner ? 'beginner' : 'experienced']
    : circuit || (options.goal === 'fitness' && !flow && template.key !== 'core')
      ? MAX_CARDIO_SECONDS
      : 0
  const reserved = current.find((entry) => entry.kind === 'steady')
  let cardioId = reserved
    ? (blockExerciseIds(reserved.block)[0] ?? null)
    : intervalExerciseId(current)
  const addCardio = (): BuiltEntry[] | null => {
    const steady = current.find((entry) => entry.kind === 'steady')
    const seconds =
      (steady?.block.kind === 'sets' ? (steady.block.seconds ?? 0) : 0) + CARDIO_STEP_SECONDS
    if (seconds > maxCardio) {
      return null
    }
    if (!cardioId) {
      const entry = pickSteadyCardio(options, context, rng, used)
      if (!entry || used.has(entry.id)) {
        return null
      }
      cardioId = entry.id
    }
    const block: PlanSourceBlock = {
      kind: 'sets',
      sets: 1,
      restSeconds: 0,
      exercise: cardioId,
      seconds,
    }
    const next = inOrder([
      ...current.filter((entry) => entry !== steady),
      { kind: 'steady', block },
    ])
    if (!fits(next)) {
      return null
    }
    used.add(cardioId)
    return next
  }

  // Around reserved cardio there are few sets. None is left alone while there is room, and two
  // accessories with one set each become one with two.
  while (reserved) {
    const second = addSet(2)
    if (second) {
      current = second
      continue
    }
    const alone = current.filter(
      (entry) => entry.role === 'accessory' && !entry.keep && setCount(entry.block) === 1,
    )
    if (alone.length < 2) {
      break
    }
    current = current.filter((entry) => entry !== alone.at(-1))
  }

  while (meter.seconds(current) < budget * FILL_TARGET) {
    // A second set of what is there is worth more than one set of something new.
    const next = addSet(2) ?? addExercise() ?? addSet() ?? addFinisher() ?? addCardio()
    if (!next) {
      break
    }
    current = next
  }

  return current
}

/**
 * Trimming can leave 4, 4, 1 and 1 sets. A single set is hardly worth setting up for, so the
 * exercises with most sets give theirs, while it still fits.
 */
function evenOutSets(entries: BuiltEntry[], budget: number): BuiltEntry[] {
  const meter = createMeter()
  const sets = ({ block }: BuiltEntry) => (block.kind === 'sets' ? block.sets : 0)
  let current = entries
  for (;;) {
    const slots = current.filter((entry) => entry.kind === 'slot' && sets(entry) > 0)
    const single = slots.find((entry) => sets(entry) === 1)
    const most = Math.max(0, ...slots.map(sets))
    // The later of the longest ones, so the first lift gives last.
    const giver = slots.filter((entry) => sets(entry) === most).at(-1)
    if (!single || !giver || most < 3) {
      return current
    }
    const next = current.map((entry) =>
      entry === single
        ? withSetCount(entry, 2)
        : entry === giver
          ? withSetCount(entry, most - 1)
          : entry,
    )
    if (meter.seconds(next) > Math.max(budget, meter.seconds(current))) {
      return current
    }
    current = next
  }
}

/** Never below 90 s: sources 1 and 2 in docs/routine-generator.md. */
const SHORTER_MAIN_RESTS = [120, 90]

/**
 * The last step before giving up on the time: a strength session rests less between the sets of
 * its main lifts.
 */
function shortenMainRests(
  entries: BuiltEntry[],
  budget: number,
  options: GeneratorOptions,
): BuiltEntry[] {
  let current = entries
  if (options.goal !== 'strength' && options.goal !== 'sport') {
    return current
  }

  for (const rest of SHORTER_MAIN_RESTS) {
    if (createMeter().seconds(current) <= budget) {
      break
    }
    current = current.map((entry) =>
      entry.role === 'main' && entry.block.kind === 'sets' && (entry.block.restSeconds ?? 0) > rest
        ? { ...entry, block: { ...entry.block, restSeconds: rest } }
        : entry,
    )
  }

  return current
}

/** Fewest stations of a short full-body circuit: a leg, a push and a pull, which its slots open with. */
const MIN_STATIONS = 3

/**
 * Three rounds of four exercises are worth more than two of five: a circuit gives up its last
 * stations when that lets it do another round, or fit at all.
 */
function balanceCircuit(
  entries: BuiltEntry[],
  budget: number,
  { experience }: GeneratorOptions,
): BuiltEntry[] {
  const meter = createMeter()
  const most = experience === 'beginner' ? 3 : 4
  const versions = entries.flatMap((entry) => {
    const { block } = entry
    if (entry.kind !== 'slot' || block.kind !== 'circuit') {
      return []
    }
    return Array.from(
      { length: Math.max(1, block.exercises.length - MIN_STATIONS + 1) },
      (_, drop) =>
        Array.from({ length: most - 1 }, (__, index) => {
          const exercises = block.exercises.slice(0, block.exercises.length - drop)
          const next = { ...entry, block: { ...block, rounds: most - index, exercises } }
          return entries.map((item) => (item === entry ? next : item))
        }),
    ).flat()
  })
  // Most stations first, and for each the most rounds first.
  const fitting = versions.filter(
    (next) =>
      meter.seconds(next) <= budget &&
      meter.volume(next).every(({ sets }) => sets <= MAX_SETS_PER_MUSCLE),
  )
  const full = fitting.find((next) => meter.seconds(next) >= budget * FILL_TARGET)
  const fullest = [...fitting].sort((a, b) => meter.seconds(b) - meter.seconds(a))[0]
  return full ?? fullest ?? entries
}

/** The easy cardio the session is built around, when it asks for it. */
function reserveCardio(input: FitInput): BuiltEntry | null {
  const { options, context, rng, used, cardioSeconds: seconds = 0 } = input
  const exercise = seconds > 0 ? pickSteadyCardio(options, context, rng, used) : null
  if (!exercise) {
    return null
  }

  used.add(exercise.id)
  return {
    kind: 'steady',
    block: { kind: 'sets', sets: 1, restSeconds: 0, exercise: exercise.id, seconds },
  }
}

/**
 * Fits one routine to its session: pairs before trimming when it is too long, adds useful work when
 * it is too short, and notes when it stays short.
 */
/** The skill block counts as an exercise: the last accessory that no region needs gives way. */
function roomForSkill(entries: BuiltEntry[], most: number): BuiltEntry[] {
  let current = entries
  while (exerciseCount(current) > most) {
    const spares = current.filter(
      (entry) =>
        entry.kind === 'slot' &&
        entry.role === 'accessory' &&
        (['lower', 'push', 'pull'] as const).every(
          (region) =>
            !covers(entry, region) ||
            current.some((other) => other !== entry && covers(other, region)),
        ),
    )
    const spare = spares.findLast((entry) => !entry.keep) ?? spares.at(-1)
    if (!spare) {
      return current
    }
    current = current.filter((entry) => entry !== spare)
  }
  return current
}

export function fitSession(input: FitInput): BuiltEntry[] {
  const { template, options, notes } = input
  const sessionBudget = sessionBudgetSeconds(options.sessionMinutes)
  const meter = createMeter()

  const all =
    template.style === 'circuit' && template.fullBody
      ? balanceCircuit(completeRegions(input), sessionBudget, options)
      : completeRegions(input)
  const cardio = reserveCardio(input)
  // `fitDay` gives up a power block before main lifts lose sets. The skill block is what the session
  // promises, so it stays and the lifts share the rest.
  const skill = template.groundedPower ? all.filter((entry) => entry.kind === 'power') : []
  const complete =
    skill.length > 0
      ? roomForSkill(
          all.filter((entry) => !skill.includes(entry)),
          maxExercises(options.experience) - exerciseCount(skill),
        )
      : all
  // The rest of the session is fitted to the time that the cardio leaves. When it follows a timed
  // block on its own, that block's changeover grows by the lead-in.
  const kept = [...skill, ...(cardio ? [cardio] : [])]
  const budget = sessionBudget - meter.seconds(kept) - kept.length * MIN_BLOCK_LEAD_IN_SECONDS
  // The skill block counts toward the muscle limit, but only the slots give way.
  const capped = capVolume(inOrder([...skill, ...complete]), meter).filter(
    (entry) => !skill.includes(entry),
  )
  const paired = pairToFit(capped, budget, options, meter)
  // Whether it is over budget is only known after the rests have had their turn.
  let trimNotes: GeneratorNote[] = []
  const trim = (from: BuiltEntry[]) => {
    trimNotes = []
    const cut = trimKeepingRegions(from, template, budget, trimNotes)
    return evenOutSets(shortenMainRests(cut, budget, options), budget)
  }
  // Trimming cannot take an accessory out of a pair: when it stays too long, they part again.
  const single = structuredClone(capped)
  let trimmed = trim(paired)
  if (createMeter().seconds(trimmed) > budget) {
    trimmed = trim(single)
  }
  if (createMeter().seconds(trimmed) > budget) {
    notes.push(...trimNotes)
  }
  const left = new Set(trimmed.flatMap(({ block }) => blockExerciseIds(block)))
  const removed = paired.filter(
    (entry) => entry.kind === 'slot' && !blockExerciseIds(entry.block).some((id) => left.has(id)),
  )
  const fitted = grow(input, inOrder([...trimmed, ...kept]), removed, sessionBudget)

  const seconds = createMeter().seconds(fitted)
  if (seconds < sessionBudget * FILL_TARGET) {
    notes.push({ code: 'short-on-purpose', detail: String(estimatedMinutes(seconds)) })
  }

  return fitted
}
