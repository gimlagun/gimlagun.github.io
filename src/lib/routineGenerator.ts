import {
  defaultRoutineEstimatedMinutes,
  defaultRoutines,
  type DefaultRoutine,
  type DefaultRoutineCategoryId,
  createRoutineFromDefault,
} from '@/data/defaultRoutines'
import {
  exerciseCatalogById,
  type CatalogExercise,
  type EquipmentId,
  type SportId,
} from '@/data/exercises'
import {
  agilityDoses,
  dayTemplates,
  FITNESS_CIRCUIT_MINUTES,
  fullBodySports,
  JUMP_SHARE,
  fitnessCardioSeconds,
  SKILL_BLOCK_MINUTES,
  skillSharesBySport,
  jumpSports,
  slotsBySport,
  standInIds,
  TWO_SKILL_BLOCKS_MINUTES,
  type DayTemplate,
  type OtherCardio,
  steadyCardioIds,
} from '@/data/planTemplates'
import { ageDials, balanceShare, skillShares, sportBalanceShare } from '@/lib/ageDials'
import {
  jumpStep,
  ladderStep,
  readyMadeJumpStep,
  restedForJumps,
  withJumpLimits,
} from '@/lib/jumps'
import { exerciseTakesWarmup, exerciseCatalogId } from '@/lib/exerciseRef'
import {
  blockExerciseIds,
  buildDayEntries,
  effortTexts,
  canBeLoaded,
  hasBalanceExercise,
  libraryRoutineFitsOptions,
  toRoutineBlock,
  type BuiltEntry,
  type EaseOnArea,
  type ExperienceLevel,
  type GeneratorContext,
  type GeneratorNote,
  type GeneratorOptions,
  maxRunSeconds,
  pickSteadyCardio,
  estimateEntries,
  sessionBudgetSeconds,
} from '@/lib/planGenerator'
import { exerciseSides, targetForRound, workSecondsOf } from '@/lib/blockHelpers'
import type { Block, Exercise } from '@/lib/blockModel'
import { amountSeconds } from '@/lib/timeAmounts'
import { createRng, hashString, type Rng } from '@/lib/random'
import { isRun } from '@/lib/runs'
import type { RecentTraining, TrainedRegion } from '@/lib/recentTraining'
import { catalogExerciseRef, type RoutineInput } from '@/lib/routines'
import { estimatedMinutes } from '@/lib/format'
import {
  circuitExceptIds,
  drillIds,
  fitSession,
  lastResortIds,
  regionOf,
  type Region,
  FILL_TARGET,
} from '@/lib/sessionFit'

export const routineFocusIds = [
  'auto',
  'full-body',
  'upper',
  'lower',
  'push',
  'pull',
  'core',
  'conditioning',
  'cardio',
  'mobility',
  'sport',
] as const
export const routineGoalIds = ['strength', 'muscle', 'fitness'] as const
export const routineMinutes = [20, 30, 45, 60, 75] as const

export type RoutineFocus = (typeof routineFocusIds)[number]
export type RoutineGoal = (typeof routineGoalIds)[number]

export type RoutineRequest = {
  focus: RoutineFocus
  /** What a 'sport' routine is for. The others do not read it. */
  sport?: SportId
  goal: RoutineGoal
  minutes: number
  experience: ExperienceLevel
  equipment: EquipmentId[]
  easeOn: EaseOnArea[]
  /** Always or never a balance exercise. Missing goes by age. */
  balance?: boolean
  /** Cardio the user does elsewhere, which general fitness then needs less of. Missing: not said. */
  otherCardio?: OtherCardio
  /** Back after a break: less work, and nothing hard or jumped. */
  easyStart?: boolean
}
export type RoutineContext = Omit<GeneratorContext, 'useLibrary'> & {
  /** Steers 'auto' to what the week lacks, or else to what has rested longest. */
  recentTraining?: RecentTraining
  /** From the profile: some ask for more agility or balance. */
  sports?: readonly SportId[]
  /** The longest of the last 30 days; missing or 0 when there was none. */
  longestRunSeconds?: number
}
export type GeneratedRoutine = {
  routine: RoutineInput
  /** What 'auto' became. */
  focus: Exclude<RoutineFocus, 'auto'>
  notes: GeneratorNote[]
}

type ResolvedFocus = GeneratedRoutine['focus']

const focusTemplates: Record<ResolvedFocus, string[]> = {
  'full-body': ['full-body-a', 'full-body-b', 'full-body-c'],
  upper: ['upper', 'upper-b'],
  lower: ['lower', 'lower-b'],
  push: ['push', 'push-b'],
  pull: ['pull', 'pull-b'],
  core: ['core'],
  conditioning: ['conditioning-circuit', 'conditioning-intervals'],
  cardio: ['easy-cardio'],
  mobility: ['mobility-flow'],
  sport: ['sport'],
}

/** The page always names one; this is only for a request without it. */
export const DEFAULT_SPORT: SportId = 'running'

/** The sport to prepare for, or null for any other focus. */
function sportOf(focus: RoutineFocus, request: RoutineRequest): SportId | null {
  return focus === 'sport' ? (request.sport ?? DEFAULT_SPORT) : null
}

/** Yoga is a practice, not a sport to get strong for: docs/routine-criteria.md, "Sport by sport". */
const flowSports: SportId[] = ['yoga']

function isFlow(focus: RoutineFocus, request: RoutineRequest): boolean {
  const sport = sportOf(focus, request)
  return focus === 'mobility' || (sport !== null && flowSports.includes(sport))
}

const surpriseFocuses: ResolvedFocus[] = ['full-body', 'upper', 'lower', 'push', 'pull']

const trainedRegions: TrainedRegion[] = ['lower', 'push', 'pull']

const surpriseRegions: Partial<Record<ResolvedFocus, TrainedRegion[]>> = {
  'full-body': trainedRegions,
  upper: ['push', 'pull'],
  lower: ['lower'],
  push: ['push'],
  pull: ['pull'],
}

/** Longer ago than this, more rest makes no difference. */
const RESTED_DAYS = 14

/** Days since the latest work on any part of the focus; today counts like yesterday. */
function restDays(focus: ResolvedFocus, recent: RecentTraining | undefined): number {
  const days = (surpriseRegions[focus] ?? []).map((region) =>
    Math.max(recent?.[region] ?? RESTED_DAYS, 1),
  )
  return Math.min(RESTED_DAYS, ...days)
}

/** Strength days a week before 'auto' offers anything else: the guideline's two, or more for who wants strength. */
const STRENGTH_DAYS_FIRST: Record<RoutineGoal, number> = { fitness: 2, strength: 3, muscle: 3 }
/** How often it then does. Not always, so that "Another one" still leads to strength. */
const MISSING_SHARE = 2 / 3

type MissingQuality = 'cardio' | 'mobility'

/** What the last week lacks, cardio first. Without enough strength, that comes before both. */
function missingQuality(
  request: Pick<RoutineRequest, 'goal' | 'otherCardio'>,
  recent: RecentTraining | undefined,
): MissingQuality | null {
  const week = recent?.week
  if (!week || week.strengthDays < STRENGTH_DAYS_FIRST[request.goal]) {
    return null
  }
  if (!week.cardio && request.otherCardio !== 'plenty') {
    return 'cardio'
  }
  return week.mobility ? null : 'mobility'
}

/** The focus that brings what the week lacks, in its turns. */
function missingFocus(request: RoutineRequest, context: RoutineContext): ResolvedFocus | null {
  const missing = missingQuality(request, context.recentTraining)
  const rng = createRng(hashString(`missing:${context.seed}`))
  if (!missing || rng.next() >= MISSING_SHARE) {
    return null
  }
  // Conditioning works the whole body hard, so only when all of it has rested.
  const rested = restDays('full-body', context.recentTraining) > 1
  return missing === 'cardio' && rested && !request.easyStart && rng.next() < 0.5
    ? 'conditioning'
    : missing
}

/** The guideline: every muscle group on two days a week or more. */
const REGION_DAYS = 2
/** How often 'auto' goes by it. Not always, so that "Another one" can change the focus. */
const COVER_SHARE = 0.8

/**
 * The focus that works the most of what has had fewer than two days this week, without what worked
 * today or yesterday. Null when that is one region, which the ordinary draw handles.
 */
function coveringFocus(recent: RecentTraining | undefined): 'full-body' | 'upper' | null {
  const days = recent?.regionDays
  if (!days) {
    return null
  }
  const due = trainedRegions.filter((region) => days[region] < REGION_DAYS)
  const covers = (focus: 'full-body' | 'upper') =>
    restDays(focus, recent) > 1 &&
    due.filter((region) => surpriseRegions[focus]?.includes(region)).length > 1
  return covers('full-body') ? 'full-body' : covers('upper') ? 'upper' : null
}

/** Whether a surprise works several regions so that each has its two days, to say so. */
export function surpriseCovers(
  requested: RoutineFocus,
  chosen: ResolvedFocus,
  recent: RecentTraining | undefined,
): boolean {
  return requested === 'auto' && chosen === coveringFocus(recent)
}

/** What a surprise adds to the week, to say why it is no strength routine. */
export function surpriseAdds(
  requested: RoutineFocus,
  chosen: ResolvedFocus,
): MissingQuality | null {
  if (requested !== 'auto') {
    return null
  }
  return chosen === 'mobility'
    ? 'mobility'
    : chosen === 'cardio' || chosen === 'conditioning'
      ? 'cardio'
      : null
}

/** The work of today or yesterday that 'auto' kept away from, to say why it chose as it did. */
export function surpriseReason(
  requested: RoutineFocus,
  chosen: ResolvedFocus,
  recent: RecentTraining | undefined,
): { region: TrainedRegion; when: 'today' | 'yesterday' } | null {
  if (
    requested !== 'auto' ||
    !surpriseRegions[chosen] ||
    !recent ||
    restDays(chosen, recent) <= 1
  ) {
    return null
  }

  const [latest] = trainedRegions
    .flatMap((region) => {
      const days = recent[region]
      return days !== undefined && days <= 1 ? [{ region, days }] : []
    })
    .sort((a, b) => a.days - b.days)
  return latest ? { region: latest.region, when: latest.days === 0 ? 'today' : 'yesterday' } : null
}

const descriptionKeys: Record<string, string> = {
  'full-body-a': 'planGenerator.routineDescriptions.fullBody',
  'full-body-b': 'planGenerator.routineDescriptions.fullBody',
  'full-body-c': 'planGenerator.routineDescriptions.fullBody',
  upper: 'planGenerator.routineDescriptions.upper',
  'upper-b': 'planGenerator.routineDescriptions.upperB',
  lower: 'planGenerator.routineDescriptions.lower',
  'lower-b': 'planGenerator.routineDescriptions.lowerB',
  push: 'planGenerator.routineDescriptions.push',
  'push-b': 'planGenerator.routineDescriptions.pushB',
  pull: 'planGenerator.routineDescriptions.pull',
  'pull-b': 'planGenerator.routineDescriptions.pullB',
  core: 'routineGenerator.descriptions.core',
  'conditioning-circuit': 'planGenerator.routineDescriptions.conditioningCircuit',
  'conditioning-intervals': 'planGenerator.routineDescriptions.conditioningIntervals',
  'easy-cardio': 'planGenerator.routineDescriptions.easyCardio',
  'mobility-flow': 'routineGenerator.descriptions.mobility',
  sport: 'routineGenerator.descriptions.sport',
}

/** The answers as the plan generator takes them, also for changing the routine afterwards. */
export function generatorOptions(request: RoutineRequest, focus: ResolvedFocus): GeneratorOptions {
  // Conditioning, easy cardio, mobility and a sport have no goal of their own to choose.
  const flow = isFlow(focus, request)
  const goal = flow
    ? 'fitness'
    : focus === 'conditioning' || focus === 'sport'
      ? focus
      : focus === 'cardio'
        ? 'conditioning'
        : request.goal

  return {
    goal,
    sport: flow ? null : sportOf(focus, request),
    experience: request.experience,
    weekdays: [1],
    sessionMinutes: request.minutes,
    equipment: [...new Set(request.equipment)],
    easeOn: [...new Set(request.easeOn)],
    ...(request.balance === undefined ? {} : { balance: request.balance }),
  }
}

/** The plan progression texts that talk about weeks do not suit a routine that stands alone. */
function progressionKey(
  focus: ResolvedFocus,
  runs: boolean,
  flow: boolean,
  goal: GeneratorOptions['goal'],
): string {
  if (flow) {
    return 'routineGenerator.progression.mobility'
  }
  if (focus === 'cardio') {
    return `planGenerator.progression.${runs ? 'easyRun' : 'easyCardio'}`
  }
  return goal === 'strength' || goal === 'muscle' || goal === 'sport'
    ? `planGenerator.progression.${goal}`
    : `routineGenerator.progression.${goal}`
}

/** Lighter sets before a heavy lift: docs/routine-generator.md, "Warm-up sets". */
const WARMUP_REPS = [5, 3]

/** Short sessions have no room for them. */
function addWarmupSets(entries: BuiltEntry[], options: GeneratorOptions): BuiltEntry[] {
  if (options.goal !== 'strength' || options.sessionMinutes <= 20) {
    return entries
  }

  const loadable = (id: string) => {
    const exercise = exerciseCatalogById.get(id)
    return exercise !== undefined && canBeLoaded(exercise, options)
  }
  return entries.map((entry) => {
    const { block } = entry
    return entry.role === 'main' &&
      block.kind === 'sets' &&
      block.reps !== undefined &&
      exerciseTakesWarmup(catalogExerciseRef(block.exercise)) &&
      loadable(block.exercise)
      ? { ...entry, block: { ...block, warmup: WARMUP_REPS.map((reps) => ({ reps })) } }
      : entry
  })
}

/** Whether the cardio done elsewhere changes the routine. 'auto' may turn out to be a full body. */
export function asksOtherCardio({
  focus,
  goal,
}: {
  focus: RoutineFocus
  goal: GeneratorOptions['goal']
}): boolean {
  return goal === 'fitness' && (focus === 'full-body' || focus === 'auto')
}

/**
 * What the skill block of a full-body routine trains (for strength, only power), and whether any
 * other routine has balance work. One draw for both: as the shares grow with age, the same seed only
 * gains. Why, and the shares: docs/routine-generator.md, "Skill block" and "Age".
 */
function skillsFor(
  focus: ResolvedFocus,
  request: RoutineRequest,
  context: RoutineContext,
): { power: boolean; balance: boolean; agility: boolean } {
  const hasSkillBlock =
    focus === 'full-body' && request.goal === 'fitness' && request.minutes >= SKILL_BLOCK_MINUTES
  const draw = createRng(hashString(`skill:${context.seed}`)).next()
  const sport = sportOf(focus, request)
  if (sport && !isFlow(focus, request)) {
    return sportSkills(sport, draw, request, context)
  }
  if (!hasSkillBlock) {
    // Power serves strength too, before the main lift.
    const forStrength =
      focus === 'full-body' && request.goal === 'strength' && request.minutes >= SKILL_BLOCK_MINUTES
    return {
      power: forStrength && draw < ageDials(context.age).power,
      balance: draw >= 1 - balanceShare(request.balance, context.age, false),
      agility: false,
    }
  }

  // Power has the low end of the draw up to its share at 40, then agility its own turns, and power
  // grows past them. Without balance work, power has the turns that nobody takes.
  const { power: share } = ageDials(context.age)
  const shares = skillShares(request.balance, context.age, context.sports)
  const balance = draw >= 1 - shares.balance
  const from = ageDials(null).power
  const agility = draw >= from && draw < from + shares.agility
  const power = !agility && draw < share + shares.agility
  return { power: power || !(balance || agility), balance, agility }
}

/**
 * A sport routine always opens with power, or with agility in its turns when the sport changes
 * direction. Balance comes on top, more often for the sports that ask for it.
 */
function sportSkills(
  sport: SportId,
  draw: number,
  request: RoutineRequest,
  context: RoutineContext,
): { power: boolean; balance: boolean; agility: boolean } {
  const hasBlock = request.minutes >= SKILL_BLOCK_MINUTES
  const own = hasBlock ? skillSharesBySport[sport] : undefined
  const shares = skillShares(request.balance, context.age, [sport])
  const balance = sportBalanceShare(sport, request.balance, context.age, hasBlock)
  const from = ageDials(null).power
  const agility = own?.agility !== undefined && draw >= from && draw < from + shares.agility
  return { power: hasBlock && !agility, balance: draw >= 1 - balance, agility }
}

/** Whether the sports of the profile change what the routine opens with. */
export function usesSports(
  request: Pick<RoutineRequest, 'focus' | 'goal' | 'minutes'>,
  sports: readonly SportId[],
): boolean {
  return (
    asksOtherCardio(request) &&
    request.minutes >= SKILL_BLOCK_MINUTES &&
    sports.some((id) => skillSharesBySport[id])
  )
}

/** Whether the power block is one of jumps, in a stream of its own. */
function jumpsDue(focus: ResolvedFocus, request: RoutineRequest, context: RoutineContext): boolean {
  return (
    !request.easyStart &&
    jumpStep(request, context.age, context.jumps) > 0 &&
    restedForJumps(context.jumps) &&
    // The sports with jumps and landings train them every time.
    (jumpSports.some((id) => id === sportOf(focus, request)) ||
      createRng(hashString(`jumps:${context.seed}`)).next() < JUMP_SHARE)
  )
}

/** The template for a routine that stands alone, choosier than a week's about its exercises. */
function routineTemplate(
  key: string,
  options: GeneratorOptions,
  otherCardio: OtherCardio | undefined,
): DayTemplate {
  const base = dayTemplates[key] as DayTemplate
  const ownSlots = options.goal === 'sport' && options.sport ? slotsBySport[options.sport] : null
  // Their slots leave out what the sport does not need: no region is added to them.
  const template = {
    ...base,
    // Only for plans: here the skill block decides.
    power: false,
    ...(ownSlots
      ? { slots: ownSlots, fullBody: fullBodySports.some((id) => id === options.sport) }
      : {}),
  }
  // A short session gets its cardio from the format: docs/routine-generator.md, "Cardio in general
  // fitness".
  const circuit =
    template.fullBody === true &&
    options.goal === 'fitness' &&
    otherCardio !== 'plenty' &&
    options.sessionMinutes <= FITNESS_CIRCUIT_MINUTES
  return {
    ...template,
    ...(circuit ? { style: 'circuit' as const } : {}),
    slots: (circuit
      ? template.slots.filter(({ patterns }) => !patterns.includes('carry'))
      : template.slots
    ).map((slot) => ({
      ...slot,
      lastResortIds: lastResortIds(slot.role, options),
      exceptIds: [
        ...(slot.exceptIds ?? []),
        // A drill is no lead at all: better a real push-up, with a note that it is a level up.
        ...(slot.role === 'accessory' ? [] : drillIds),
        ...(circuit ? circuitExceptIds : []),
      ],
    })),
  }
}

/** The kinds of strength work a focus promises; one of them is enough. */
const focusRegions: Partial<Record<ResolvedFocus, Region[]>> = {
  upper: ['push', 'pull'],
  lower: ['lower'],
  push: ['push'],
  pull: ['pull'],
}

function lacksFocus(
  focus: ResolvedFocus,
  entries: readonly BuiltEntry[],
  except: readonly string[] = [],
): boolean {
  const wanted = focusRegions[focus]
  if (!wanted) {
    return false
  }

  return !entries
    .filter((entry) => entry.kind !== 'warmup')
    .flatMap(({ block }) => blockExerciseIds(block))
    .filter((id) => !except.includes(id))
    .some((id) => {
      const exercise = exerciseCatalogById.get(id)
      const region = exercise ? regionOf(exercise) : null
      return region !== null && wanted.includes(region)
    })
}

function mainLiftSets(entries: readonly BuiltEntry[]): Map<string, number> {
  const sets = new Map<string, number>()
  for (const { role, block } of entries) {
    if (role === 'main' && block.kind !== 'interval') {
      const count = block.kind === 'sets' ? block.sets : 'rounds' in block ? (block.rounds ?? 0) : 0
      for (const id of blockExerciseIds(block)) {
        sets.set(id, (sets.get(id) ?? 0) + count)
      }
    }
  }
  return sets
}

/** In a strength routine the main lifts come first: power stays only when they keep every set. */
function buildFocus(focus: ResolvedFocus, request: RoutineRequest, context: RoutineContext) {
  const skills = skillsFor(focus, request, context)
  const built = buildWith(skills, focus, request, context)
  if (focus !== 'full-body' || request.goal !== 'strength' || !skills.power) {
    return built
  }

  const plain = buildWith({ ...skills, power: false }, focus, request, context)
  const sets = mainLiftSets(built.fitted)
  const keepsSets = [...mainLiftSets(plain.fitted)].every(
    ([id, count]) => (sets.get(id) ?? 0) >= count,
  )
  const overBudget = ({ notes }: typeof built) => notes.some(({ code }) => code === 'over-budget')
  return keepsSets && (!overBudget(built) || overBudget(plain)) ? built : plain
}

const CARDIO_STEP_SECONDS = 5 * 60
/** A walk after a run is at least this long. */
const LEAST_WALK_SECONDS = 5 * 60
/** A run this long in the last 30 days makes the user a runner. */
const RUNS_SECONDS = 20 * 60

/**
 * One steady effort for the whole time. At an easy pace it is its own warm-up, so only balance work
 * comes before it.
 */
function easyCardio(
  entries: readonly BuiltEntry[],
  options: GeneratorOptions,
  context: RoutineContext & GeneratorContext,
  rng: Rng,
  used: Set<string>,
): BuiltEntry[] {
  const fitted = entries.filter(({ kind }) => kind === 'balance')
  const steady = (exercise: string, seconds: number): BuiltEntry => ({
    kind: 'steady',
    block: { kind: 'sets', sets: 1, restSeconds: 0, exercise, seconds },
  })
  // As long as the app shows the time that was asked: one movement needs little time in between.
  let seconds = options.sessionMinutes * 60
  while (
    seconds > CARDIO_STEP_SECONDS &&
    estimatedMinutes(estimateEntries([...fitted, steady('walking', seconds)])) >
      options.sessionMinutes
  ) {
    seconds -= CARDIO_STEP_SECONDS
  }

  // Who runs, but not for so long yet, runs as far as the limit goes and walks the rest.
  const limit = maxRunSeconds(options, context)
  const run = Math.min(limit, seconds - LEAST_WALK_SECONDS)
  const walksAfter =
    limit < seconds && run >= seconds / 2 && (context.longestRunSeconds ?? 0) >= RUNS_SECONDS
  const exercise = pickSteadyCardio(options, context, rng, used, walksAfter ? run : seconds)
  if (!exercise) {
    return fitted
  }
  used.add(exercise.id)
  if (isRun(exercise.id) && walksAfter) {
    used.add('walking')
    return [...fitted, steady(exercise.id, run), steady('walking', seconds - run)]
  }
  return [...fitted, steady(exercise.id, isRun(exercise.id) ? Math.min(seconds, limit) : seconds)]
}

/** Whether the routine has sets to take away, for who comes back after a break. */
function startsEasier(focus: ResolvedFocus, request: RoutineRequest): boolean {
  return request.easyStart === true && focus !== 'cardio' && !isFlow(focus, request)
}

/** One set or round less of everything, down to two. A session cut short says how long it takes. */
function lighten(
  entries: readonly BuiltEntry[],
  minutes: number,
  notes: GeneratorNote[],
): BuiltEntry[] {
  let lighter = entries.map((entry): BuiltEntry => {
    const { block } = entry
    if (entry.kind !== 'slot' && entry.kind !== 'power') {
      return entry
    }
    if (block.kind === 'sets' && block.sets > 2) {
      return { ...entry, block: { ...block, sets: block.sets - 1 } }
    }
    return block.kind === 'circuit' && block.rounds > 2
      ? { ...entry, block: { ...block, rounds: block.rounds - 1 } }
      : entry
  })
  // Where nothing has a set to spare, the last accessory goes instead.
  if (lighter.every((entry, index) => entry === entries[index])) {
    const spare = lighter.findLast(({ kind, role }) => kind === 'slot' && role === 'accessory')
    if (spare && lighter.filter(({ kind }) => kind === 'slot').length > 2) {
      lighter = lighter.filter((entry) => entry !== spare)
    }
  }
  const seconds = estimateEntries(lighter)
  if (seconds < sessionBudgetSeconds(minutes) * FILL_TARGET) {
    const known = notes.findIndex(({ code }) => code === 'short-on-purpose')
    if (known >= 0) {
      notes.splice(known, 1)
    }
    notes.push({ code: 'short-on-purpose', detail: String(estimatedMinutes(seconds)) })
  }
  return lighter
}

function buildWith(
  skills: ReturnType<typeof skillsFor>,
  focus: ResolvedFocus,
  request: RoutineRequest,
  context: RoutineContext,
) {
  const limited = withJumpLimits(
    generatorOptions(skills.balance ? { ...request, balance: true } : request, focus),
    context,
  )
  const options = request.easyStart ? { ...limited, jumpStep: 0 } : limited
  // A plan builds on known exercises; one routine at a time, they would only come back every day.
  const generatorContext = { ...context, performedCatalogIds: [], useLibrary: false }
  const rng = createRng(context.seed)
  const keys = isFlow(focus, request)
    ? focusTemplates.mobility
    : focusTemplates[focus].filter(
        (id) => !request.easyStart || dayTemplates[id]?.finisher !== 'interval',
      )
  const key = rng.pick(keys) as string
  const template = {
    ...routineTemplate(key, options, request.otherCardio),
    ...(request.easyStart ? { finisher: null } : {}),
    ...(skills.power || skills.agility
      ? { groundedPower: true, jumps: jumpsDue(focus, request, context), agility: skills.agility }
      : {}),
    // Two blocks take too much of a short session from the strength work.
    ...((skills.power || skills.agility) &&
    skills.balance &&
    request.minutes < TWO_SKILL_BLOCKS_MINUTES
      ? { balanceInWarmup: true }
      : {}),
  }
  const notes: GeneratorNote[] = []
  const used = new Set<string>()
  const entries = addWarmupSets(
    buildDayEntries(template, options, generatorContext, rng, used, notes),
    options,
  )
  const full =
    focus === 'cardio'
      ? easyCardio(entries, options, generatorContext, rng, used)
      : fitSession({
          template,
          entries,
          options,
          context: generatorContext,
          rng,
          used,
          notes,
          cardioSeconds: asksOtherCardio({ focus, goal: options.goal })
            ? fitnessCardioSeconds(request.minutes, request.otherCardio)
            : 0,
        })

  const fitted = startsEasier(focus, request) ? lighten(full, request.minutes, notes) : full

  if (lacksFocus(focus, fitted)) {
    // It says what the dropped slots would, once.
    const others = notes.filter((note) => note.code !== 'slot-dropped')
    return {
      focus,
      options,
      key,
      circuit: template.style === 'circuit',
      skills,
      fitted,
      notes: [...others, { code: 'focus-unavailable' as const, detail: focus }],
    }
  }

  return { focus, options, key, circuit: template.style === 'circuit', skills, fitted, notes }
}

function build(request: RoutineRequest, context: RoutineContext) {
  if (request.focus !== 'auto') {
    return buildFocus(request.focus, request, context)
  }

  const missing = missingFocus(request, context)
  if (missing) {
    return buildFocus(missing, request, context)
  }
  const covering = coveringFocus(context.recentTraining)
  if (covering && createRng(hashString(`whole:${context.seed}`)).next() < COVER_SHARE) {
    const built = buildFocus(covering, request, context)
    // As below: nobody should be surprised with a stand-in alone.
    if (!lacksFocus(covering, built.fitted, standInIds)) {
      return built
    }
  }

  // A stream of its own, so 'auto' builds the same routine as asking for the focus it lands on.
  const rng = createRng(hashString(`focus:${context.seed}`))
  let open = surpriseFocuses
  for (;;) {
    const best = Math.max(...open.map((candidate) => restDays(candidate, context.recentTraining)))
    const rested = open.filter((candidate) => restDays(candidate, context.recentTraining) === best)
    const focus = rng.pick(rested) ?? 'full-body'
    const built = buildFocus(focus, request, context)
    open = open.filter((candidate) => candidate !== focus)
    // A stand-in is worth doing when asked for, but nobody should be surprised with it alone.
    if (open.length === 0 || !lacksFocus(focus, built.fitted, standInIds)) {
      return built
    }
  }
}

export function generateRoutine(
  request: RoutineRequest,
  context: RoutineContext,
): GeneratedRoutine {
  const { focus, options, key, circuit, skills, fitted, notes } = build(request, context)
  const assisted = fitted
    .flatMap(({ block }) => blockExerciseIds(block))
    .some((id) => exerciseCatalogById.get(id)?.assisted)
  // A session that stays short is named by what it takes, not by what was asked.
  const short = notes.find((note) => note.code === 'short-on-purpose')
  const fullBody = focus === 'full-body'
  const sport = sportOf(focus, request)
  const power = fitted.find(({ kind }) => kind === 'power')
  const powerIds = power ? blockExerciseIds(power.block) : []
  const skillText = powerIds.some((id) => ladderStep(id) !== undefined)
    ? 'jumps'
    : powerIds.some((id) => id in agilityDoses)
      ? 'agility'
      : 'power'
  const runs = fitted.flatMap(({ block }) => blockExerciseIds(block)).some(isRun)
  const walksAfter =
    runs &&
    focus === 'cardio' &&
    fitted.some(({ block }) => blockExerciseIds(block).includes('walking'))
  const description = [
    startsEasier(focus, request) ? context.t('routineGenerator.descriptions.easyStart') : '',
    context.t(
      fullBody && circuit
        ? 'routineGenerator.descriptions.fullBodyCircuit'
        : options.sport && slotsBySport[options.sport]
          ? `planGenerator.routineDescriptions.${options.sport}`
          : (descriptionKeys[key] as string),
    ),
    power ? context.t(`routineGenerator.descriptions.${skillText}`) : '',
    skills.balance ? context.t('routineGenerator.descriptions.balance') : '',
    fullBody && fitted.some(({ kind }) => kind === 'steady')
      ? context.t('routineGenerator.descriptions.easyCardio')
      : '',
    options.sport ? context.t('routineGenerator.descriptions.sportPrep') : '',
    walksAfter ? context.t('routineGenerator.descriptions.walkAfter') : '',
    ...effortTexts(
      fitted.map(({ block }) => block),
      context.t,
    ),
    context.t(progressionKey(focus, runs, isFlow(focus, request), options.goal)),
    assisted ? context.t('planGenerator.progression.assisted') : '',
  ]
    .filter(Boolean)
    .join(' ')

  return {
    routine: {
      name: context.t('routineGenerator.name', {
        focus: sport
          ? context.t('routineGenerator.sportName', { sport: context.t(`catalog.sports.${sport}`) })
          : context.t(`routineGenerator.focus.${focus}`),
        minutes: short ? Number(short.detail) : request.minutes,
      }),
      description,
      blocks: fitted.map(({ block }) => toRoutineBlock(block)),
      libraryRoutineId: null,
    },
    focus,
    notes: notes.filter(
      (note, index) =>
        notes.findIndex(
          (candidate) => candidate.code === note.code && candidate.detail === note.detail,
        ) === index,
    ),
  }
}

/** Seeds to choose from; when none of them changes enough, the answers leave no other exercises. */
const ANOTHER_ATTEMPTS = 8
/** How many routines before the one on screen the next one also keeps away from. */
export const EARLIER_ROUTINES = 3
/** What a focus shown every time weighs, next to 1 for having seen all of the exercises. */
const SAME_FOCUS_WEIGHT = 0.5

function mainExerciseIds(entries: readonly BuiltEntry[]): Set<string> {
  return new Set(
    entries
      .filter((entry) => !['warmup', 'balance', 'power'].includes(entry.kind))
      .flatMap(({ block }) => blockExerciseIds(block)),
  )
}

/**
 * The next seed whose routine changes at least half of the exercises, or null when none does. Of
 * those, the one with least from the `earlier` seeds. With `varyFocus`, 'auto' also moves away from
 * the focuses just shown: whoever asks for another one has seen what suits the week best.
 */
export function anotherSeed(
  request: RoutineRequest,
  context: RoutineContext,
  { earlier = [], varyFocus = false }: { earlier?: readonly number[]; varyFocus?: boolean } = {},
): number | null {
  const made = (seed: number) => {
    const { focus, fitted } = build(request, { ...context, seed })
    return { seed, focus, ids: mainExerciseIds(fitted) }
  }
  const current = made(context.seed)
  if (current.ids.size === 0) {
    return null
  }
  const shown = [current, ...earlier.slice(0, EARLIER_ROUTINES).map(made)]
  const seen = new Set(shown.flatMap(({ ids }) => [...ids]))

  const repeats = ({ focus, ids }: ReturnType<typeof made>) =>
    [...ids].filter((id) => seen.has(id)).length / Math.max(1, ids.size) +
    (varyFocus && request.focus === 'auto'
      ? (SAME_FOCUS_WEIGHT * shown.filter((routine) => routine.focus === focus).length) /
        shown.length
      : 0)

  const [best] = Array.from({ length: ANOTHER_ATTEMPTS }, (_, index) =>
    made(context.seed + (index + 1) * 7919),
  )
    .filter(
      ({ ids }) => [...current.ids].filter((id) => ids.has(id)).length <= current.ids.size / 2,
    )
    .map((routine) => ({ seed: routine.seed, score: repeats(routine) }))
    .sort((a, b) => a.score - b.score)
  return best?.seed ?? null
}

function libraryExercises(routine: DefaultRoutine): CatalogExercise[] {
  return routine.blocks
    .flatMap((block) => {
      switch (block.kind) {
        case 'sets':
          return [block.exercise.catalogId]
        case 'interval':
          return [block.catalogId]
        default:
          return block.exercises.map((exercise) => exercise.catalogId)
      }
    })
    .flatMap((id) => exerciseCatalogById.get(id) ?? [])
}

/** Seconds an exercise is worked in a round: the clock's work time, or what its target asks. */
function roundSeconds(block: Block, exercise: Exercise, round: number): number {
  return block.format.kind === 'timed'
    ? workSecondsOf(block.format, exercise) * exerciseSides(exercise)
    : amountSeconds(exercise, targetForRound(exercise, round))
}

/** How long a library routine has the user running. */
function libraryRunSeconds(routine: DefaultRoutine): number {
  return createRoutineFromDefault(routine, 'en').blocks.reduce((sum, block) => {
    const rounds = block.format.kind === 'amrap' ? 0 : block.format.rounds
    return (
      sum +
      block.exercises
        .filter(({ ref }) => isRun(exerciseCatalogId(ref)))
        .reduce((total, run) => {
          let seconds = 0
          for (let round = 0; round < rounds; round += 1) {
            seconds += roundSeconds(block, run, round)
          }
          return total + seconds * block.repeat.times
        }, 0)
    )
  }, 0)
}

/** What the exercises of a library routine train, or null when that is unclear. */
function libraryFocus(routine: DefaultRoutine): ResolvedFocus | null {
  const exercises = libraryExercises(routine)
  if (exercises.length > 0 && exercises.every((entry) => entry.pattern === 'mobility')) {
    return 'mobility'
  }
  if (routine.category === 'conditioning') {
    // One steady effort, against anything with rounds or a second pace.
    const [only] = routine.blocks
    return routine.blocks.length === 1 &&
      only?.kind === 'sets' &&
      only.sets === 1 &&
      steadyCardioIds.includes(only.exercise.catalogId)
      ? 'cardio'
      : 'conditioning'
  }

  const regions = exercises.flatMap((entry) => regionOf(entry) ?? [])
  const has = new Set(regions)
  const lower = has.has('lower')
  const push = has.has('push')
  const pull = has.has('pull')

  if (!lower && !push && !pull) {
    return regions.length >= 3 ? 'core' : null
  }
  // One exercise does not make a day.
  if (regions.filter((region) => region !== 'core').length < 2) {
    return null
  }
  if (lower) {
    return push && pull ? 'full-body' : push || pull ? null : 'lower'
  }
  return push && pull ? 'upper' : push ? 'push' : 'pull'
}

/** Library categories that serve a goal, the closest first. */
const goalCategories: Record<RoutineGoal, DefaultRoutineCategoryId[]> = {
  strength: ['strength'],
  muscle: ['hypertrophy'],
  fitness: ['functional', 'hypertrophy', 'strength'],
}

/** Library routines that fit the answers, best first; none for a focus the library cannot tell. */
export function matchingLibraryRoutines(
  request: RoutineRequest,
  count = 1,
  context: Pick<RoutineContext, 'age' | 'jumps' | 'maxRunSeconds'> = {},
): DefaultRoutine[] {
  const { focus, goal, minutes, experience } = request
  // 'auto' has no focus until a routine is generated: ask with that one. The library has no easier
  // versions.
  if (focus === 'auto' || startsEasier(focus, request)) {
    return []
  }

  const options = {
    ...withJumpLimits(generatorOptions(request, focus), context),
    jumpStep: readyMadeJumpStep(request, context),
  }
  // Asked for only when every session has it: few of the library's do.
  const balance = balanceShare(request.balance, context.age, false) === 1
  const sport = sportOf(focus, request)
  // Core, conditioning, cardio, mobility and sport routines are not split by goal in the library.
  const byGoal = !['core', 'conditioning', 'cardio', 'mobility', 'sport'].includes(focus)
  const rank = (routine: DefaultRoutine) =>
    byGoal ? goalCategories[goal].indexOf(routine.category) : 0
  const distance = (routine: DefaultRoutine) =>
    Math.abs(defaultRoutineEstimatedMinutes(routine) - minutes)

  return defaultRoutines
    .filter((routine) => {
      const length = defaultRoutineEstimatedMinutes(routine)
      return (
        routine.levels.includes(experience) &&
        length >= minutes * 0.75 &&
        length <= minutes * 1.05 &&
        rank(routine) >= 0 &&
        libraryRoutineFitsOptions(routine, options) &&
        libraryRunSeconds(routine) <= maxRunSeconds(options, context) &&
        (!balance || hasBalanceExercise(routine)) &&
        (sport
          ? routine.sports.includes(sport) &&
            // Preparing for a sport is not another session of it.
            !['conditioning', 'cardio'].includes(libraryFocus(routine) ?? '')
          : libraryFocus(routine) === focus)
      )
    })
    .sort((a, b) => rank(a) - rank(b) || distance(a) - distance(b))
    .slice(0, count)
}
