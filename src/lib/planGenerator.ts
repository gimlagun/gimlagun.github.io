import {
  exerciseCatalog,
  exerciseCatalogById,
  localizedText,
  muscleWork,
  outsideFamilies,
  type CatalogExercise,
  type EquipmentId,
  type MovementPatternId,
  type SportId,
} from '@/data/exercises'
import type { DefaultRoutine } from '@/data/defaultRoutines'
import {
  libraryPlanEquipment,
  libraryPlanLongestMinutes,
  libraryPlanRoutines,
  libraryPlanSports,
  libraryPlans,
  type LibraryPlan,
} from '@/data/libraryPlans'
import {
  accessoryStandIns,
  beginnerIds,
  betterGear,
  dayTemplates,
  defaultWarmupIds,
  balanceIds,
  balanceSports,
  beginnerBalanceIds,
  easeOnAreaIds,
  experienceLevelIds,
  fitnessCardioSeconds,
  finisherStations,
  agilityDoses,
  groundedPowerIds,
  generatorGoalIds,
  heavyLiftIds,
  INTERVAL_EASY_START_SECONDS,
  intervalsByLevel,
  LONG_EFFORT_SECONDS,
  rotationAndSideIds,
  TRUNK_TURN_REPS,
  trunkTurnIds,
  jumpIds,
  jumpLadder,
  limitationRules,
  powerExcept,
  powerExceptBySport,
  powerIds,
  powerPrescription,
  prescriptionFor,
  SKILL_BLOCK_MINUTES,
  skillAgility,
  skillPower,
  skillLiftIds,
  sportSpecificPowerIds,
  sportSlotsFor,
  splitFor,
  TWO_SKILL_BLOCKS_MINUTES,
  steadyCardioForExperienced,
  steadyCardioIds,
  warmupByPattern,
  type DayTemplate,
  type EaseOnArea,
  type ExperienceLevel,
  type GeneratorGoal,
  type IntervalPrescription,
  type OtherCardio,
  type Slot,
  type SlotRole,
} from '@/data/planTemplates'
import { ageDials, balanceShare } from '@/lib/ageDials'
import { ladderStep, readyMadeJumpStep, withJumpLimits, type JumpHistory } from '@/lib/jumps'
import { mapRotation } from '@/lib/planDays'
import { buildSourceBlock, exerciseFromSource, numberedName } from '@/lib/planSource'
import type {
  PlanSource,
  PlanSourceBlock,
  PlanSourceExercise,
  PlanSourceRoutine,
} from '@/lib/planSource'
import type { Block } from '@/lib/blockModel'
import { MIN_BLOCK_LEAD_IN_SECONDS } from '@/lib/blockFlow'
import { fitnessWeek, joinsQualities, weekdayGap, type FitnessDay } from '@/lib/fitnessWeek'
import { routineEstimate } from '@/lib/timeEstimate'
import { createRng, hashString, type Rng } from '@/lib/random'
import { isRun, runLimitSeconds } from '@/lib/runs'

export { easeOnAreaIds, experienceLevelIds, generatorGoalIds }
export type { EaseOnArea, ExperienceLevel, GeneratorGoal }

export type GeneratorOptions = {
  goal: GeneratorGoal
  /** Required when the goal is to support a sport. */
  sport: SportId | null
  experience: ExperienceLevel
  /** ISO weekdays 1..7, unique, at least one. */
  weekdays: number[]
  sessionMinutes: number
  /** Bodyweight is always implied. */
  equipment: EquipmentId[]
  easeOn: EaseOnArea[]
  /** A balance exercise in every session or in none. Missing goes by age. */
  balance?: boolean
  /** Cardio the user does elsewhere, which general fitness then needs less of. Missing: not said. */
  otherCardio?: OtherCardio
  /** Worked out by `withJumpLimits` and never stored: no jump above this step of the ladder. */
  jumpStep?: number
  /** Worked out too: no long bouts of bouncing either. */
  noImpact?: boolean
}

export type GeneratorContext = {
  seed: number
  /** i18n for plan and routine names and descriptions. */
  t: (key: string, options?: Record<string, unknown>) => string
  /** For catalog and library names inside descriptions. */
  language: string
  /** Exercise keys the user starred. */
  favoriteKeys: readonly string[]
  /** Catalog ids found in session history. */
  performedCatalogIds: readonly string[]
  /** Sets how often balance comes up. Missing when the user gave no birth year. */
  age?: number | null
  /** From the profile: some ask for more agility or balance. */
  sports?: readonly SportId[]
  /** What the sessions say about jumps. Missing means none yet. */
  jumps?: JumpHistory
  /** The longest run to suggest. Missing means that the user has not run lately. */
  maxRunSeconds?: number
  /** False skips the ready-made plan match. */
  useLibrary: boolean
}

export type GeneratorNoteCode =
  | 'library-plan'
  | 'split-simplified'
  | 'slot-level'
  | 'slot-dropped'
  | 'limitation'
  | 'over-budget'
  | 'short-on-purpose'
  | 'focus-unavailable'

export type GeneratorNote = { code: GeneratorNoteCode; detail?: string }

const LEVEL_CAPS: Record<ExperienceLevel, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
}

const TRANSITION_SHARE = 0.1
const MIN_TRANSITION_SECONDS = 120

/** Session length minus a transition allowance. */
export function sessionBudgetSeconds(sessionMinutes: number): number {
  const total = sessionMinutes * 60
  return Math.max(60, total - Math.max(MIN_TRANSITION_SECONDS, total * TRANSITION_SHARE))
}

function availableEquipment(equipment: readonly EquipmentId[]): Set<EquipmentId> {
  return new Set<EquipmentId>(['bodyweight', ...equipment])
}

function normalizeOptions(options: GeneratorOptions): GeneratorOptions {
  const weekdays = [...new Set(options.weekdays)]
    .filter((weekday) => Number.isInteger(weekday) && weekday >= 1 && weekday <= 7)
    .sort((a, b) => a - b)

  return {
    ...options,
    weekdays: weekdays.length > 0 ? weekdays : [1, 3, 5],
    equipment: [...new Set(options.equipment)],
    easeOn: [...new Set(options.easeOn)],
  }
}

/** Whether an exercise is doable, at the right level and not excluded by the answers. */
export function exerciseFitsOptions(entry: CatalogExercise, options: GeneratorOptions): boolean {
  const equipment = availableEquipment(options.equipment)
  return (
    entry.equipment.every((item) => equipment.has(item)) &&
    entry.level <= LEVEL_CAPS[options.experience] &&
    !isExcluded(entry, options)
  )
}

/** Whether a swap keeps the answers and the job: long easy cardio never becomes a sprint. */
export function swapFitsOptions(
  current: CatalogExercise,
  alternative: CatalogExercise,
  options: GeneratorOptions,
): boolean {
  return (
    exerciseFitsOptions(alternative, options) &&
    // Balance work stays balance work, and nothing else turns into a second one.
    (balanceIds.includes(current.id)
      ? balancePool(options).includes(alternative.id)
      : !balanceIds.includes(alternative.id)) &&
    (!steadyCardioIds.includes(current.id) || steadyCardioIds.includes(alternative.id))
  )
}

function balancePool(options: GeneratorOptions): string[] {
  return options.experience === 'beginner' ? beginnerBalanceIds : balanceIds
}

/** With balance work its exercises are for that only, so a day has exactly one; without, none. */
function isKeptForBalance(id: string, options: GeneratorOptions): boolean {
  return options.balance !== undefined && balanceIds.includes(id)
}

function isExcluded(entry: CatalogExercise, options: GeneratorOptions): boolean {
  if (options.jumpStep !== undefined && (ladderStep(entry.id) ?? 0) > options.jumpStep) {
    return true
  }
  if (options.noImpact && limitationRules.jumping.excludeIds.includes(entry.id)) {
    return true
  }

  for (const area of options.easeOn) {
    const rule = limitationRules[area]
    if (rule.excludeIds.includes(entry.id)) {
      return true
    }

    const cap = rule.patternCaps?.[entry.pattern]
    if (cap !== undefined && entry.level > cap) {
      return true
    }

    const allowed = rule.patternAllowIds?.[entry.pattern]
    if (allowed && !allowed.includes(entry.id)) {
      return true
    }
  }

  return false
}

function defaultRoutineCatalogIds(routine: DefaultRoutine): string[] {
  return routine.blocks.flatMap((block) => {
    switch (block.kind) {
      case 'sets':
        return [block.exercise.catalogId]
      case 'interval':
        return []
      default:
        return block.exercises.map((exercise) => exercise.catalogId)
    }
  })
}

function respectsLimitations(routine: DefaultRoutine, options: GeneratorOptions): boolean {
  return defaultRoutineCatalogIds(routine).every((id) => {
    const entry = exerciseCatalogById.get(id)
    return !entry || !isExcluded(entry, options)
  })
}

/** Whether a library routine is doable with the equipment and the areas to go easy on. */
export function libraryRoutineFitsOptions(
  routine: DefaultRoutine,
  options: GeneratorOptions,
): boolean {
  const equipment = availableEquipment(options.equipment)
  return (
    routine.equipment.every((item) => equipment.has(item)) && respectsLimitations(routine, options)
  )
}

export function hasBalanceExercise(routine: DefaultRoutine): boolean {
  return defaultRoutineCatalogIds(routine).some((id) => balanceIds.includes(id))
}

/** Whether some of its days have cardio: one steady effort, or intervals. */
function hasCardio(plan: LibraryPlan): boolean {
  return libraryPlanRoutines(plan).some(({ blocks }) =>
    blocks.some(
      (block) =>
        block.kind === 'interval' ||
        (block.kind === 'sets' && steadyCardioIds.includes(block.exercise.catalogId)),
    ),
  )
}

function hasIntervals(plan: LibraryPlan): boolean {
  return libraryPlanRoutines(plan).some(({ blocks }) =>
    blocks.some((block) => block.kind === 'interval' && block.rounds > 1),
  )
}

function libraryPlanMatches(
  plan: LibraryPlan,
  options: GeneratorOptions,
  allBalance: boolean,
): boolean {
  const equipment = availableEquipment(options.equipment)

  if (!plan.goals.includes(options.goal) || !plan.levels.includes(options.experience)) {
    return false
  }

  if (!plan.dayCounts.includes(options.weekdays.length)) {
    return false
  }

  if (!libraryPlanEquipment(plan).every((item) => equipment.has(item))) {
    return false
  }

  if (allBalance && !libraryPlanRoutines(plan).every(hasBalanceExercise)) {
    return false
  }

  // General fitness means strength and cardio, whoever wrote the plan.
  if (joinsQualities(options) && options.otherCardio !== 'plenty' && !hasCardio(plan)) {
    return false
  }

  // Whoever has cardio elsewhere gets no hard efforts here, as in a generated week.
  if (
    joinsQualities(options) &&
    (options.otherCardio === 'some' || options.otherCardio === 'plenty') &&
    hasIntervals(plan)
  ) {
    return false
  }

  if (libraryPlanLongestMinutes(plan) > options.sessionMinutes) {
    return false
  }

  if (
    options.goal === 'sport' &&
    options.sport &&
    !libraryPlanSports(plan).includes(options.sport)
  ) {
    return false
  }

  return libraryPlanRoutines(plan).every((routine) => respectsLimitations(routine, options))
}

const loadedEquipment: readonly EquipmentId[] = [
  'barbell',
  'dumbbell',
  'kettlebell',
  'cable',
  'machine',
]

/** How much a plan uses the user's gear: weights over bands over bodyweight. */
function equipmentUse(plan: LibraryPlan): number {
  const equipment = libraryPlanEquipment(plan)
  if (equipment.some((item) => loadedEquipment.includes(item))) {
    return 2
  }

  return equipment.includes('resistance-band') ? 1 : 0
}

/** Step 0: a ready-made plan that fits every answer, using the user's gear, best loved first. */
function matchLibraryPlan(
  options: GeneratorOptions,
  context: GeneratorContext,
): LibraryPlan | null {
  const allBalance = balanceDays(options, context) === options.weekdays.length
  const answers = { ...options, jumpStep: readyMadeJumpStep(options, context) }
  const fitting = libraryPlans.filter((plan) => libraryPlanMatches(plan, answers, allBalance))
  if (fitting.length === 0) {
    return null
  }

  const bestUse = Math.max(...fitting.map(equipmentUse))
  const matches = fitting.filter((plan) => equipmentUse(plan) === bestUse)

  const favorites = new Set(context.favoriteKeys)
  const performed = new Set(context.performedCatalogIds)
  const scored = matches.map((plan) => {
    const ids = libraryPlanRoutines(plan).flatMap(defaultRoutineCatalogIds)
    const overlap = ids.filter((id) => favorites.has(id) || performed.has(id)).length
    return { plan, overlap }
  })

  const bestOverlap = Math.max(...scored.map((entry) => entry.overlap))
  const top = scored.filter((entry) => entry.overlap === bestOverlap).map((entry) => entry.plan)

  return createRng(context.seed).pick(top) ?? null
}

/** Templates, simplified to full body when a short session cannot fit a split. */
function chooseTemplates(options: GeneratorOptions, notes: GeneratorNote[]): string[] {
  const split = splitFor(options.goal, options.experience, options.weekdays.length)
  const dayCount = options.weekdays.length

  if (options.sessionMinutes < 30 && options.goal !== 'conditioning') {
    const isFullBody = split.every((key) => dayTemplates[key]?.fullBody)
    if (!isFullBody) {
      notes.push({ code: 'split-simplified' })
      const full = ['full-body-a', 'full-body-b']
      return Array.from({ length: dayCount }, (_, index) => full[index % full.length] as string)
    }
  }

  return split
}

/** Whether an exercise really trains what the slot is for, beyond stabilizing. */
function matchesFocus(entry: CatalogExercise, slot: Slot): boolean {
  return (
    !slot.focus ||
    muscleWork(entry).some(({ muscle, level }) => level >= 2 && slot.focus?.includes(muscle))
  )
}

/** Whether an exercise is the kind of movement the slot asks for. */
function suitsSlot(entry: CatalogExercise, slot: Slot): boolean {
  return (
    slot.patterns.includes(entry.pattern) &&
    matchesFocus(entry, slot) &&
    (!slot.onlyIds || slot.onlyIds.includes(entry.id)) &&
    !slot.exceptIds?.includes(entry.id)
  )
}

/** Whether a press or a row fills the slot of a muscle that nothing at hand isolates. */
function standsIn(entry: CatalogExercise, slot: Slot, options: GeneratorOptions): boolean {
  const standIn = accessoryStandIns.get(entry.id)
  return (
    standIn !== undefined &&
    isolates(slot) &&
    !slot.onlyIds &&
    !slot.exceptIds?.includes(entry.id) &&
    slot.focus?.includes(standIn.muscle) === true &&
    !options.equipment.some((item) => standIn.gear.includes(item))
  )
}

const isolates = ({ patterns }: Slot) => patterns.length === 1 && patterns[0] === 'isolation'

function candidatesFor(slot: Slot, options: GeneratorOptions, levelCap: number): CatalogExercise[] {
  const equipment = availableEquipment(options.equipment)

  return exerciseCatalog.filter(
    (entry) =>
      (suitsSlot(entry, slot) || standsIn(entry, slot, options)) &&
      entry.equipment.every((item) => equipment.has(item)) &&
      entry.level <= levelCap &&
      !isExcluded(entry, options) &&
      !isKeptForBalance(entry.id, options) &&
      (slot.role === 'accessory' ||
        (entry.pattern !== 'isolation' &&
          entry.pattern !== 'mobility' &&
          entry.pattern !== 'cardio')),
  )
}

/** Drops the slot's last resorts while there is an exercise it would rather draw. */
function preferOverLastResorts(
  candidates: CatalogExercise[],
  slot: Slot,
  options: GeneratorOptions,
  context: GeneratorContext,
  used: ReadonlySet<string>,
): CatalogExercise[] {
  const lastResorts = slot.lastResortIds
  if (!lastResorts) {
    return candidates
  }

  const others = candidates.filter((entry) => !lastResorts.includes(entry.id))
  const fresh = others.some((entry) => !used.has(entry.id) && !isSkipped(entry, options, context))
  return fresh ? others : candidates
}

/** Whether the user can put weight on it: with nothing but the body, optional gear must be at hand. */
export function canBeLoaded(entry: CatalogExercise, options: GeneratorOptions): boolean {
  return (
    !entry.optionalEquipment ||
    entry.equipment.some((item) => item !== 'bodyweight') ||
    entry.optionalEquipment.some((item) => options.equipment.includes(item))
  )
}

/**
 * Strength and muscle plans build on heavy lifts: main slots on heavy ones only, secondary slots on
 * heavy ones or the hardest level the user can do. Falls back to all when the answers leave none.
 */
function preferHeavyLifts(
  candidates: CatalogExercise[],
  slot: Slot,
  options: GeneratorOptions,
): CatalogExercise[] {
  const buildsOnLoad = options.goal === 'strength' || options.goal === 'muscle'
  if (!buildsOnLoad || slot.role === 'accessory') {
    return candidates
  }

  const cap = LEVEL_CAPS[options.experience]
  const heavy = candidates.filter(
    (entry) =>
      (heavyLiftIds[entry.pattern]?.includes(entry.id) && canBeLoaded(entry, options)) ||
      (slot.role === 'secondary' && entry.level === cap),
  )
  return heavy.length > 0 ? heavy : candidates
}

/** Explosive work that has no place in a slot: only conditioning circuits keep the simpler jumps. */
function isMisplacedJump(entry: CatalogExercise, options: GeneratorOptions): boolean {
  return options.goal === 'conditioning'
    ? powerIds.includes(entry.id) && !jumpIds.includes(entry.id)
    : powerIds.includes(entry.id) || jumpIds.includes(entry.id)
}

/** Whether the user has gear that does the same movement better, and did not star the exercise. */
const hasBetterGear = (
  { id }: CatalogExercise,
  { equipment }: GeneratorOptions,
  { favoriteKeys }: GeneratorContext,
) => !favoriteKeys.includes(id) && equipment.some((item) => betterGear.get(id)?.includes(item))

/** Whether a slot of this plan should not draw the exercise, unless the user starred it. */
export function isSkipped(
  entry: CatalogExercise,
  options: GeneratorOptions,
  context: GeneratorContext,
) {
  if (context.favoriteKeys.includes(entry.id)) {
    return false
  }

  return (
    skillLiftIds.includes(entry.id) ||
    (beginnerIds.includes(entry.id) && options.experience !== 'beginner') ||
    hasBetterGear(entry, options, context) ||
    isMisplacedJump(entry, options)
  )
}

/**
 * Skill lifts and jumps do not suit straight sets, so slots leave them out. When only used ones
 * are left, an unused skill lift within the level cap beats repeating (except on the heavy main
 * lifts of strength and muscle plans, which stay heavy). A misplaced jump never does.
 */
function preferStraightSetLifts(
  candidates: CatalogExercise[],
  slot: Slot,
  options: GeneratorOptions,
  context: GeneratorContext,
  used: ReadonlySet<string>,
): CatalogExercise[] {
  if (slot.onlyIds) {
    const best = candidates.filter((entry) => !hasBetterGear(entry, options, context))
    return best.length > 0 ? best : candidates
  }

  const kept = candidates.filter((entry) => !isSkipped(entry, options, context))
  if (kept.length === 0) {
    return candidates.filter((entry) => !isMisplacedJump(entry, options))
  }

  const buildsOnLoad = options.goal === 'strength' || options.goal === 'muscle'
  if (kept.some((entry) => !used.has(entry.id)) || (buildsOnLoad && slot.role === 'main')) {
    return kept
  }

  const cap = LEVEL_CAPS[options.experience]
  const fresh = candidates.filter(
    (entry) =>
      isSkipped(entry, options, context) &&
      !isMisplacedJump(entry, options) &&
      !used.has(entry.id) &&
      entry.level <= cap,
  )
  return fresh.length > 0 ? fresh : kept
}

/**
 * Main lifts aim at the user's level and the other slots also take one level below it. Isolation
 * and loaded trunk turns get harder with load, not skill, so any level up to the user's is as good.
 */
function levelScore(entry: CatalogExercise, slot: Slot, gap: number): number {
  if (gap < 0) {
    return gap === -1 ? 2 : 1
  }
  const byLoad = entry.pattern === 'isolation' || trunkTurnIds.includes(entry.id)
  if (gap === 0 || byLoad || isolates(slot)) {
    return 6
  }
  if (slot.role === 'main') {
    return gap === 1 ? 4 : 1
  }
  return gap === 1 ? 6 : 4
}

function scoreExercise(
  entry: CatalogExercise,
  slot: Slot,
  options: GeneratorOptions,
  context: GeneratorContext,
): number {
  const cap = LEVEL_CAPS[options.experience]
  const gap = cap - entry.level
  let score = levelScore(entry, slot, gap)

  if (context.favoriteKeys.includes(entry.id)) {
    score += 3
  }

  if (context.performedCatalogIds.includes(entry.id)) {
    score += 2
  }

  if (options.goal === 'sport' && options.sport && entry.sports.includes(options.sport)) {
    score += 4
  }

  if (slot.focus) {
    score += muscleWork(entry).filter(({ muscle }) => slot.focus?.includes(muscle)).length * 2
  }

  return score
}

export function pickExercise(
  slot: Slot,
  options: GeneratorOptions,
  context: GeneratorContext,
  rng: Rng,
  used: ReadonlySet<string>,
  notes: GeneratorNote[],
  /** What the session has: another variant of one of these comes only when nothing else is left. */
  session: Iterable<string> = used,
): CatalogExercise | null {
  const cap = LEVEL_CAPS[options.experience]
  const fitting = preferOverLastResorts(
    candidatesFor(slot, options, cap),
    slot,
    options,
    context,
    used,
  )
  let candidates = preferHeavyLifts(
    preferStraightSetLifts(fitting, slot, options, context, used),
    slot,
    options,
  )

  if (candidates.length === 0 && !slot.optional) {
    // One level lower or higher, then give up on the slot.
    const equipment = availableEquipment(options.equipment)
    const relaxed = exerciseCatalog.filter(
      (entry) =>
        suitsSlot(entry, slot) &&
        entry.equipment.every((item) => equipment.has(item)) &&
        entry.level >= Math.max(1, cap - 1) &&
        entry.level <= Math.min(3, cap + 1) &&
        !isExcluded(entry, options) &&
        !isKeptForBalance(entry.id, options) &&
        (slot.role === 'accessory' ||
          (entry.pattern !== 'isolation' &&
            entry.pattern !== 'mobility' &&
            entry.pattern !== 'cardio')),
    )

    if (relaxed.length > 0) {
      candidates = preferStraightSetLifts(relaxed, slot, options, context, used)
      notes.push({ code: 'slot-level', detail: slot.patterns[0] })
    }
  }

  if (candidates.length === 0) {
    return null
  }

  const unused = candidates.filter((entry) => !used.has(entry.id))
  const pool = outsideFamilies(unused.length > 0 ? unused : candidates, session)
  const scored = pool.map((entry) => ({
    entry,
    score: scoreExercise(entry, slot, options, context),
  }))
  const best = Math.max(...scored.map((entry) => entry.score))
  const top = scored.filter((entry) => entry.score === best).map((entry) => entry.entry)

  return rng.pick(top) ?? null
}

function targetFor(
  entry: CatalogExercise,
  reps: number | null,
): Pick<PlanSourceExercise, 'reps' | 'seconds' | 'meters' | 'calories'> {
  switch (entry.metric) {
    case 'time':
      return { seconds: entry.defaultValue }
    case 'distance':
      return { meters: entry.defaultValue }
    case 'calories':
      return { calories: entry.defaultValue }
    default:
      return {
        reps: trunkTurnIds.includes(entry.id)
          ? Math.min(reps ?? TRUNK_TURN_REPS, TRUNK_TURN_REPS)
          : (reps ?? 10),
      }
  }
}

export function setsBlock(
  entry: CatalogExercise,
  role: SlotRole,
  options: GeneratorOptions,
): PlanSourceBlock {
  const prescription = prescriptionFor(options.goal, role, options.experience)

  return {
    kind: 'sets',
    sets: prescription.sets,
    restSeconds: prescription.restSeconds,
    exercise: entry.id,
    ...targetFor(entry, prescription.reps),
  }
}

function soreForPower(options: GeneratorOptions): string[] {
  return options.easeOn.flatMap((area) => powerExcept[area] ?? [])
}

/** How much of a jump a set has, in what it is counted in: fewer landings with age. */
function jumpDose(
  id: string,
  context: GeneratorContext,
): Pick<PlanSourceExercise, 'reps' | 'seconds' | 'meters'> | undefined {
  const jump = jumpLadder[id]
  if (!jump) {
    return undefined
  }
  const less = (value: number) => Math.round(value * ageDials(context.age).landings)
  if (jump.seconds !== undefined) {
    return { seconds: less(jump.seconds) }
  }
  if (jump.meters !== undefined) {
    return { meters: less(jump.meters) }
  }
  return jump.reps === undefined ? undefined : { reps: less(jump.reps) }
}

/** The rest of the block, or the longer one that a hard jump asks for. */
function powerRest(id: string, usual: number): number {
  return Math.max(usual, jumpLadder[id]?.restSeconds ?? 0)
}

/** The jumps that suit the answers, from the highest step that has any and the one below, for variety. */
function fittingJumps(options: GeneratorOptions): CatalogExercise[] {
  const fitting = Object.entries(jumpLadder).flatMap(([id, { step }]) => {
    const entry = exerciseCatalogById.get(id)
    return entry && exerciseFitsOptions(entry, options) ? [{ entry, step }] : []
  })
  const highest = Math.max(...fitting.map(({ step }) => step))
  return fitting.filter(({ step }) => step >= highest - 1).map(({ entry }) => entry)
}

/**
 * One explosive exercise that suits the sport, in a few fast reps: a jump of the user's step, or
 * what the sport does with the arms. Without either, power that stays on the floor.
 */
function powerBlock(
  options: GeneratorOptions,
  context: GeneratorContext,
  rng: Rng,
  used: Set<string>,
  { withJumps, dose }: { withJumps: boolean; dose: { sets: number; restSeconds: number } } = {
    withJumps: true,
    dose: powerPrescription,
  },
): PlanSourceBlock | null {
  const except = [
    ...soreForPower(options),
    ...((options.sport && powerExceptBySport[options.sport]) ?? []),
  ]
  const suitsSport = (entry: CatalogExercise) =>
    !sportSpecificPowerIds.includes(entry.id) ||
    (options.sport !== null && entry.sports.includes(options.sport))
  const onTheFloor = powerIds.flatMap((id) => {
    const entry = exerciseCatalogById.get(id)
    return entry &&
      ladderStep(id) === undefined &&
      suitsSport(entry) &&
      !except.includes(id) &&
      exerciseFitsOptions(entry, options)
      ? [entry]
      : []
  })
  const slot: Slot = { patterns: [], role: 'main' }
  const best = (entries: CatalogExercise[]) => {
    const scored = entries.map((entry) => ({
      entry,
      // What was done before is no better here, or the first jump drawn would come back every time.
      score: scoreExercise(entry, slot, options, { ...context, performedCatalogIds: [] }),
    }))
    const most = Math.max(...scored.map(({ score }) => score))
    return scored.filter(({ score }) => score === most).map((item) => item.entry)
  }
  const jumps = withJumps ? best(fittingJumps(options).filter(suitsSport)) : []
  const arms = onTheFloor.filter(({ id }) => sportSpecificPowerIds.includes(id))
  const entry = rng.pick([...jumps, ...best(jumps.length > 0 ? arms : onTheFloor)])
  if (!entry) {
    return null
  }

  used.add(entry.id)
  const { reps, repsPerSide } = powerPrescription
  return {
    kind: 'sets',
    sets: dose.sets,
    restSeconds: powerRest(entry.id, dose.restSeconds),
    exercise: entry.id,
    ...(jumpDose(entry.id, context) ?? { reps: entry.perSide ? repsPerSide : reps }),
  }
}

/** A few short bouts of quick feet, from a stream of its own. */
function agilityBlock(
  template: DayTemplate,
  options: GeneratorOptions,
  context: GeneratorContext,
  used: Set<string>,
): PlanSourceBlock | null {
  const fitting = Object.keys(agilityDoses).filter((id) => {
    const entry = exerciseCatalogById.get(id)
    return entry && exerciseFitsOptions(entry, options)
  })
  const { sport } = options
  const suiting = fitting.filter(
    (id) => sport !== null && exerciseCatalogById.get(id)?.sports.includes(sport),
  )
  const id = createRng(hashString(`agility:${context.seed}:${template.key}`)).pick(
    suiting.length > 0 ? suiting : fitting,
  )
  if (!id) {
    return null
  }

  used.add(id)
  const { sets, shortSets, shortBelowMinutes, restSeconds } = skillAgility
  return {
    kind: 'sets',
    sets:
      options.experience === 'beginner' || options.sessionMinutes < shortBelowMinutes
        ? shortSets
        : sets,
    restSeconds,
    exercise: id,
    ...agilityDoses[id],
  }
}

/** Fast work without jumps, or a few when they are due. It draws from a stream of its own, like the balance exercise. */
function groundedPowerBlock(
  template: DayTemplate,
  options: GeneratorOptions,
  context: GeneratorContext,
  used: Set<string>,
): PlanSourceBlock | null {
  const { sets: most, shortSets, shortBelowMinutes, restSeconds } = skillPower
  const sets = options.sessionMinutes < shortBelowMinutes ? shortSets : most
  const stream = createRng(hashString(`power:${context.seed}:${template.key}`))
  if (options.goal === 'sport') {
    const dose = { sets, restSeconds }
    return powerBlock(options, context, stream, used, { withJumps: template.jumps === true, dose })
  }

  const sore = soreForPower(options)
  const fitting = groundedPowerIds.flatMap((id) => {
    const entry = exerciseCatalogById.get(id)
    return entry && !sore.includes(id) && exerciseFitsOptions(entry, options) ? [entry] : []
  })
  const jumps = template.jumps ? fittingJumps(options) : []
  const open = jumps.length > 0 ? jumps : fitting
  // Another day of the week may have taken one.
  const unused = open.filter(({ id }) => !used.has(id))
  const entry = stream.pick(unused.length > 0 ? unused : open)
  if (!entry) {
    return null
  }

  used.add(entry.id)
  const { reps, repsPerSide } = powerPrescription
  return {
    kind: 'sets',
    sets,
    restSeconds: powerRest(entry.id, restSeconds),
    exercise: entry.id,
    ...(jumpDose(entry.id, context) ?? { reps: entry.perSide ? repsPerSide : reps }),
  }
}

/**
 * The day's balance exercise, when asked for. It draws from a stream of its own, so the rest of the
 * day comes out as it would without it.
 */
function balanceEntry(
  template: DayTemplate,
  options: GeneratorOptions,
  context: GeneratorContext,
  used: Set<string>,
): BuiltEntry | null {
  if (!options.balance) {
    return null
  }

  const fitting = balancePool(options).flatMap((id) => {
    const entry = exerciseCatalogById.get(id)
    return entry && exerciseFitsOptions(entry, options) ? [entry] : []
  })
  const unused = fitting.filter((entry) => !used.has(entry.id))
  const rng = createRng(hashString(`balance:${context.seed}:${template.key}`))
  const entry = rng.pick(unused.length > 0 ? unused : fitting)
  if (!entry) {
    return null
  }

  used.add(entry.id)
  return {
    kind: 'balance',
    block: {
      kind: 'sets',
      sets: 2,
      restSeconds: 30,
      exercise: entry.id,
      ...targetFor(entry, entry.defaultValue),
    },
  }
}

/** Per-side exercises count twice, so they get half the work to keep rounds near 2:30. */
function warmupExercise(entry: CatalogExercise): PlanSourceExercise | null {
  if (entry.metric === 'time') {
    return { exercise: entry.id, seconds: Math.min(entry.defaultValue, entry.perSide ? 20 : 30) }
  }

  if (entry.metric === 'reps') {
    return { exercise: entry.id, reps: Math.min(entry.defaultValue, entry.perSide ? 5 : 10) }
  }

  return { exercise: entry.id }
}

function warmupBlock(
  patterns: readonly MovementPatternId[],
  options: GeneratorOptions,
  rng: Rng,
  balance: PlanSourceExercise | null,
): PlanSourceBlock {
  const equipment = availableEquipment(options.equipment)
  const ids: string[] = []
  const usable = (id: string) => {
    const entry = exerciseCatalogById.get(id)
    return (
      entry !== undefined &&
      !ids.includes(id) &&
      !isKeptForBalance(id, options) &&
      entry.equipment.every((item) => equipment.has(item)) &&
      !isExcluded(entry, options)
    )
  }

  // One mobility move per each of the day's first patterns, the seed choosing among its options.
  const leading = [...new Set(patterns)].slice(0, 3)
  for (let index = 0; index < 3 && leading.length > 0; index += 1) {
    const pattern = leading[index % leading.length] as MovementPatternId
    const id = rng.pick((warmupByPattern[pattern] ?? []).filter(usable))
    if (id) {
      ids.push(id)
    }
  }

  for (const id of defaultWarmupIds) {
    if (ids.length >= 3) {
      break
    }
    if (usable(id)) {
      ids.push(id)
    }
  }

  // Balance work takes the place of the last one, in a short session also when it has its own block,
  // so fewer lifts are lost.
  const kept = balance || (options.balance && options.sessionMinutes <= 30) ? ids.slice(0, 2) : ids
  const exercises = kept.flatMap((id) => {
    const entry = exerciseCatalogById.get(id)
    const source = entry ? warmupExercise(entry) : null
    return source ? [source] : []
  })
  if (balance) {
    exercises.push(balance)
  }

  return {
    kind: 'circuit',
    rounds: options.sessionMinutes <= 30 ? 1 : 2,
    restBetweenRoundsSeconds: 0,
    exercises: exercises.length > 0 ? exercises : [{ exercise: 'cat-cow', reps: 10 }],
  }
}

function circuitExercise(entry: CatalogExercise, options: GeneratorOptions): PlanSourceExercise {
  const prescription = prescriptionFor(options.goal, 'secondary', options.experience)
  const target = entry.metric === 'time' ? { seconds: 40 } : targetFor(entry, prescription.reps)

  return { exercise: entry.id, ...target }
}

function conditioningCircuit(
  template: DayTemplate,
  options: GeneratorOptions,
  context: GeneratorContext,
  rng: Rng,
  used: Set<string>,
  notes: GeneratorNote[],
): PlanSourceBlock {
  const exercises: PlanSourceExercise[] = []

  for (const slot of template.slots) {
    const session = exercises.map(({ exercise }) => exercise)
    const entry = pickExercise(slot, options, context, rng, used, notes, session)
    if (!entry) {
      notes.push({ code: 'slot-dropped', detail: slot.patterns[0] })
      continue
    }
    used.add(entry.id)
    exercises.push(circuitExercise(entry, options))
  }

  return {
    kind: 'circuit',
    rounds: options.experience === 'beginner' ? 3 : 4,
    restBetweenRoundsSeconds: 60,
    exercises: exercises.length > 0 ? exercises : [{ exercise: 'air-squat', reps: 15 }],
  }
}

/**
 * One unhurried circuit at the catalog targets. It drops to one round rather than letting `fitDay`
 * remove the only block of the session.
 */
function flowCircuit(
  template: DayTemplate,
  options: GeneratorOptions,
  context: GeneratorContext,
  rng: Rng,
  used: Set<string>,
  notes: GeneratorNote[],
  reserved: readonly BuiltEntry[],
): PlanSourceBlock {
  const exercises = template.slots.flatMap((slot) => {
    const entry = pickExercise(slot, options, context, rng, used, notes)
    if (!entry) {
      if (!slot.optional) {
        notes.push({ code: 'slot-dropped', detail: slot.patterns[0] })
      }
      return []
    }
    used.add(entry.id)
    return [{ exercise: entry.id }]
  })
  const block: PlanSourceBlock = {
    kind: 'circuit',
    rounds: 2,
    restBetweenRoundsSeconds: 0,
    exercises: exercises.length > 0 ? exercises : [{ exercise: 'cat-cow' }],
  }
  const tooLong =
    estimateEntries([...reserved, { kind: 'slot', block }]) >
    sessionBudgetSeconds(options.sessionMinutes)

  return tooLong ? { ...block, rounds: 1 } : block
}

/** The exercises of a session without its warm-up, which may well prepare a harder variant. */
export function workIds(entries: readonly BuiltEntry[]): string[] {
  return entries.flatMap(({ kind, block }) => (kind === 'warmup' ? [] : blockExerciseIds(block)))
}

export function finisherBlock(
  options: GeneratorOptions,
  rng: Rng,
  dayIds: ReadonlySet<string>,
): PlanSourceBlock | null {
  const equipment = availableEquipment(options.equipment)
  const taken = new Set(dayIds)
  // A cardio station and a strength one, each drawn from what fits the level and the limitations.
  const exercises = [finisherStations.cardio, finisherStations.strength].flatMap((table) => {
    const fitting = table.filter(({ id }) => {
      const entry = exerciseCatalogById.get(id)
      return (
        entry &&
        !taken.has(id) &&
        entry.level <= LEVEL_CAPS[options.experience] &&
        entry.equipment.every((item) => equipment.has(item)) &&
        !isExcluded(entry, options)
      )
    })
    const station = rng.pick(outsideFamilies(fitting, taken))
    if (!station) {
      return []
    }
    taken.add(station.id)
    return [
      station.seconds !== undefined
        ? { exercise: station.id, seconds: station.seconds }
        : { exercise: station.id, reps: station.reps },
    ]
  })

  return exercises.length > 0 ? { kind: 'amrap', durationSeconds: 120, exercises } : null
}

const STEADY_STEP_SECONDS = 5 * 60

/** Who prepares for running runs, whatever the app has seen. */
export function maxRunSeconds(
  { sport }: Pick<GeneratorOptions, 'sport'>,
  context: Pick<GeneratorContext, 'maxRunSeconds'>,
): number {
  return Math.max(context.maxRunSeconds ?? 0, runLimitSeconds(0, sport ? [sport] : []))
}

/** Steady cardio the answers allow, narrowed to what "go easy on" prefers when possible. */
export function pickSteadyCardio(
  options: GeneratorOptions,
  context: GeneratorContext,
  rng: Rng,
  used: ReadonlySet<string>,
  /** How long it would take: too long for a run leaves running out, when there is anything else. */
  seconds = 0,
): CatalogExercise | null {
  const fitting = steadyCardioIds.flatMap((id) => {
    const entry = exerciseCatalogById.get(id)
    return entry &&
      exerciseFitsOptions(entry, options) &&
      (options.experience !== 'beginner' || !steadyCardioForExperienced.includes(id))
      ? [entry]
      : []
  })
  const preferredIds = options.easeOn.flatMap((area) => limitationRules[area].preferSteadyIds ?? [])
  const preferred = fitting.filter((entry) => preferredIds.includes(entry.id))
  const candidates = preferred.length > 0 ? preferred : fitting
  const unused = candidates.filter((entry) => !used.has(entry.id))
  const open = unused.length > 0 ? unused : candidates
  const short = open.filter(({ id }) => !isRun(id) || seconds <= maxRunSeconds(options, context))
  const pool = short.length > 0 ? short : open

  const scored = pool.map((entry) => ({
    entry,
    score:
      (context.favoriteKeys.includes(entry.id) ? 3 : 0) +
      (context.performedCatalogIds.includes(entry.id) ? 2 : 0),
  }))
  const best = Math.max(...scored.map(({ score }) => score))
  return rng.pick(scored.filter(({ score }) => score === best).map(({ entry }) => entry)) ?? null
}

/** Fewest rounds worth calling intervals, when little time is left. */
const MIN_INTERVAL_ROUNDS = 4

/** The hard efforts for the level, the longest first, then with fewer rounds. */
function intervalVersions(
  exercise: CatalogExercise,
  options: GeneratorOptions,
  context: GeneratorContext,
): BuiltEntry[] {
  const name = context.t('planGenerator.intervalName', {
    exercise: localizedText(exercise.name, context.language).toLocaleLowerCase(context.language),
  })
  const prescriptions = intervalsByLevel[options.experience]
  const last = prescriptions.at(-1) as IntervalPrescription
  const shorter = Array.from({ length: last.rounds - MIN_INTERVAL_ROUNDS }, (_, index) => ({
    ...last,
    rounds: last.rounds - 1 - index,
  }))
  return [...prescriptions, ...shorter].map((prescription) => ({
    kind: 'finisher',
    block: { kind: 'interval', name, exercise: exercise.id, ...prescription },
  }))
}

/**
 * What an interval day is made of: easy minutes, then hard efforts, all in one movement. Flat
 * walking is no hard effort past the first level, so there it is only for who can do nothing else.
 */
function intervalEntries(
  before: readonly BuiltEntry[],
  options: GeneratorOptions,
  context: GeneratorContext,
  rng: Rng,
  used: ReadonlySet<string>,
): { easy: BuiltEntry; hard: BuiltEntry } | null {
  const notWalking = new Set([...used, 'walking'])
  const drawn = pickSteadyCardio(
    options,
    context,
    rng,
    options.experience === 'beginner' ? used : notWalking,
    // The whole day is in this movement, easy minutes included.
    sessionBudgetSeconds(options.sessionMinutes),
  )
  if (!drawn) {
    return null
  }

  const easy: BuiltEntry = {
    kind: 'warmup',
    block: {
      kind: 'sets',
      sets: 1,
      restSeconds: 0,
      exercise: drawn.id,
      seconds: INTERVAL_EASY_START_SECONDS,
    },
  }
  const versions = intervalVersions(drawn, options, context)
  const budget = sessionBudgetSeconds(options.sessionMinutes)
  const hard =
    versions.find((entry) => estimateEntries([easy, ...before, entry]) <= budget) ??
    (versions.at(-1) as BuiltEntry)

  // Minutes too few for easy cardio at the end go to the start.
  const spare = budget - estimateEntries([easy, ...before, hard])
  const closes = steadyBlock(drawn, [easy, ...before, hard], budget, STEADY_STEP_SECONDS) !== null
  const longer = closes ? 0 : Math.max(0, Math.floor(spare / 60)) * 60
  return {
    easy: {
      ...easy,
      block: { ...easy.block, seconds: INTERVAL_EASY_START_SECONDS + longer } as PlanSourceBlock,
    },
    hard,
  }
}

/** The movement of the day's intervals, which its easy cardio keeps. */
export function intervalExerciseId(entries: readonly BuiltEntry[]): string | null {
  for (const { block } of entries) {
    if (block.kind === 'interval' && block.exercise) {
      return block.exercise
    }
  }
  return null
}

/** One steady effort in five-minute steps, as long as the session and the day allow. */
function steadyBlock(
  entry: CatalogExercise,
  entries: readonly BuiltEntry[],
  budgetSeconds: number,
  maxSeconds: number,
): PlanSourceBlock | null {
  for (let seconds = maxSeconds; seconds > 0; seconds -= STEADY_STEP_SECONDS) {
    const block: PlanSourceBlock = {
      kind: 'sets',
      sets: 1,
      restSeconds: 0,
      exercise: entry.id,
      seconds,
    }
    if (estimateEntries([...entries, { kind: 'steady', block }]) <= budgetSeconds) {
      return block
    }
  }

  return null
}

export type BuiltEntry = {
  kind: 'warmup' | 'balance' | 'power' | 'slot' | 'finisher' | 'steady'
  role?: SlotRole
  keep?: boolean
  block: PlanSourceBlock
}

export function blockExerciseIds(block: PlanSourceBlock): string[] {
  if (block.kind === 'interval') {
    return []
  }
  return block.kind === 'sets'
    ? [block.exercise]
    : block.exercises.map((exercise) => exercise.exercise)
}

export function toRoutineBlock(block: PlanSourceBlock): Block {
  return buildSourceBlock(block, exerciseFromSource)
}

export function estimateEntries(entries: readonly BuiltEntry[]): number {
  return routineEstimate(entries.map((entry) => toRoutineBlock(entry.block)))
}

function reduceSets(entries: BuiltEntry[], role: SlotRole, minSets: number): boolean {
  let changed = false

  for (const entry of entries) {
    if (entry.kind !== 'slot' || entry.role !== role) {
      continue
    }

    if (entry.block.kind === 'sets' && entry.block.sets > minSets) {
      entry.block.sets -= 1
      changed = true
    }

    // A circuit never drops below two rounds, however tight the budget is.
    if (entry.block.kind === 'circuit' && entry.block.rounds > Math.max(2, minSets)) {
      entry.block.rounds -= 1
      changed = true
    }
  }

  return changed
}

/** A short session gives up the second balance set before it loses a lift. */
function shortenBalance(entries: BuiltEntry[], budgetSeconds: number): boolean {
  if (budgetSeconds > sessionBudgetSeconds(20)) {
    return false
  }

  const entry = entries.find((item) => item.kind === 'balance')
  if (entry?.block.kind !== 'sets' || entry.block.sets <= 1) {
    return false
  }

  entry.block.sets = 1
  return true
}

/**
 * Makes room for the power block without gutting the strength work: accessories go, then secondary
 * slots keep two sets and main lifts three. Null when the day has no power block or that is not
 * enough.
 */
function fitAroundPower(
  entries: readonly BuiltEntry[],
  budgetSeconds: number,
): BuiltEntry[] | null {
  if (!entries.some((entry) => entry.kind === 'power')) {
    return null
  }

  // Trimming changes the blocks, and the caller may still need the originals.
  const current = entries.map((entry) => ({ ...entry, block: { ...entry.block } }))
  while (estimateEntries(current) > budgetSeconds) {
    const lastAccessory = current.findLastIndex(
      (entry) => entry.role === 'accessory' && !entry.keep,
    )
    if (lastAccessory >= 0) {
      current.splice(lastAccessory, 1)
    } else if (
      !shortenBalance(current, budgetSeconds) &&
      !reduceSets(current, 'secondary', 2) &&
      !reduceSets(current, 'main', 3)
    ) {
      return null
    }
  }

  return current
}

/** Trims a day until its estimate fits the session budget, in the documented order. */
export function fitDay(
  entries: BuiltEntry[],
  budgetSeconds: number,
  notes: GeneratorNote[],
): BuiltEntry[] {
  const withPower = fitAroundPower(entries, budgetSeconds)
  if (withPower) {
    return withPower
  }

  // Copied where it changes in place: the caller may still need the original.
  const current = entries
    .filter((entry) => entry.kind !== 'power')
    .map((entry) => (entry.kind === 'balance' ? { ...entry, block: { ...entry.block } } : entry))

  while (estimateEntries(current) > budgetSeconds) {
    // On an interval-only day the finisher is the session, so it stays.
    const finisher = current.findIndex((entry) => entry.kind === 'finisher')
    if (finisher >= 0 && current.some((entry) => entry.kind === 'slot')) {
      current.splice(finisher, 1)
      continue
    }

    const lastAccessory = current.findLastIndex(
      (entry) => entry.kind === 'slot' && entry.role === 'accessory' && !entry.keep,
    )
    if (lastAccessory >= 0) {
      current.splice(lastAccessory, 1)
      continue
    }

    if (reduceSets(current, 'accessory', 1)) {
      continue
    }

    if (reduceSets(current, 'secondary', 1)) {
      continue
    }

    if (shortenBalance(current, budgetSeconds)) {
      continue
    }

    const lastSecondary = current.findLastIndex(
      (entry) => entry.kind === 'slot' && entry.role === 'secondary',
    )
    if (lastSecondary >= 0) {
      current.splice(lastSecondary, 1)
      continue
    }

    if (reduceSets(current, 'main', 2)) {
      continue
    }

    const lastKept = current.findLastIndex((entry) => entry.keep)
    if (lastKept >= 0) {
      current.splice(lastKept, 1)
      continue
    }

    notes.push({ code: 'over-budget' })
    break
  }

  return current
}

function descriptionKey(templateKey: string): string {
  if (templateKey.startsWith('full-body')) return 'fullBody'
  if (templateKey === 'upper-b') return 'upperB'
  if (templateKey === 'lower-b') return 'lowerB'
  if (templateKey === 'push-b') return 'pushB'
  if (templateKey === 'pull-b') return 'pullB'
  if (templateKey === 'legs-b') return 'legsB'
  if (templateKey === 'upper') return 'upper'
  if (templateKey === 'lower') return 'lower'
  if (templateKey === 'push') return 'push'
  if (templateKey === 'pull') return 'pull'
  if (templateKey === 'legs') return 'legs'
  if (templateKey === 'mobility') return 'mobility'
  if (templateKey === 'conditioning-circuit') return 'conditioningCircuit'
  if (templateKey === 'easy-cardio') return 'easyCardio'
  if (templateKey === 'conditioning-intervals') return 'conditioningIntervals'
  return 'sport'
}

/** How to do what needs more than the text of the goal: trunk turns and long efforts. */
export function effortTexts(
  blocks: readonly PlanSourceBlock[],
  t: GeneratorContext['t'],
): string[] {
  const turns = blocks.flatMap(blockExerciseIds).some((id) => trunkTurnIds.includes(id))
  const longEfforts = blocks.some(
    (block) => block.kind === 'interval' && (block.workSeconds ?? 0) >= LONG_EFFORT_SECONDS,
  )
  return [
    turns ? t('planGenerator.progression.trunkTurns') : '',
    longEfforts ? t('planGenerator.progression.longEfforts') : '',
  ].filter(Boolean)
}

/** What an opening block of power, jumps or quick feet is for, and how to do it. */
export function skillTextKey(ids: readonly string[]): string {
  const kind = ids.some((id) => ladderStep(id) !== undefined)
    ? 'jumps'
    : ids.some((id) => id in agilityDoses)
      ? 'agility'
      : 'power'
  return `routineGenerator.descriptions.${kind}`
}

function routineDescription(
  templateKey: string,
  options: GeneratorOptions,
  context: GeneratorContext,
  blocks: readonly PlanSourceBlock[],
  power: string,
): string {
  const exerciseIds = blocks.flatMap(blockExerciseIds)
  const key = descriptionKey(templateKey)
  // Sports with slots of their own have a description of their own too.
  const base = context.t(
    `planGenerator.routineDescriptions.${key === 'sport' && sportDaySlots(options) ? options.sport : key}`,
  )
  // There are no repetitions to keep in reserve, nor weight to add, on a mobility day.
  const progression = context.t(
    key === 'mobility'
      ? 'routineGenerator.progression.mobility'
      : `planGenerator.progression.${templateKey !== 'easy-cardio' ? options.goal : exerciseIds.some(isRun) ? 'easyRun' : 'easyCardio'}`,
  )
  // A strength day of general fitness also says how to do its cardio.
  const closing = !joinsQualities(options)
    ? []
    : blocks.some(({ kind }) => kind === 'interval')
      ? [context.t('planGenerator.routineDescriptions.closingIntervals')]
      : exerciseIds.some((id) => steadyCardioIds.includes(id))
        ? [context.t('routineGenerator.descriptions.easyCardio')]
        : []
  const assisted = exerciseIds.some((id) => exerciseCatalogById.get(id)?.assisted)
    ? context.t('planGenerator.progression.assisted')
    : ''

  return [base, power, ...closing, ...effortTexts(blocks, context.t), progression, assisted]
    .filter(Boolean)
    .join(' ')
}

/** The slots a sport day swaps in for the chosen sport, when it has its own. */
function sportDaySlots(options: GeneratorOptions): Slot[] | undefined {
  return options.goal === 'sport' && options.sport
    ? sportSlotsFor(options.sport, options.sessionMinutes, options.experience)
    : undefined
}

/**
 * The untrimmed blocks of one day: warm-up, power, slots and finisher. `used` collects the exercises
 * taken, so later picks avoid them. The order of the random draws is part of the output.
 */
function warmupStation(block: PlanSourceBlock): PlanSourceExercise | null {
  if (block.kind !== 'sets') {
    return null
  }
  const { exercise, reps, seconds } = block
  return {
    exercise,
    ...(reps === undefined ? {} : { reps }),
    ...(seconds === undefined ? {} : { seconds }),
  }
}

export function buildDayEntries(
  template: DayTemplate,
  options: GeneratorOptions,
  context: GeneratorContext,
  rng: Rng,
  used: Set<string>,
  notes: GeneratorNote[],
): BuiltEntry[] {
  // A mobility flow is its own warm-up.
  const balance = balanceEntry(template, options, context, used)
  const inWarmup = template.balanceInWarmup && balance ? warmupStation(balance.block) : null
  const reserved = balance && !inWarmup ? [balance] : []
  if (template.style === 'flow') {
    const block = flowCircuit(template, options, context, rng, used, notes, reserved)
    return [...reserved, { kind: 'slot', role: 'accessory', keep: true, block }]
  }

  if (template.finisher === 'interval') {
    const intervals = intervalEntries(reserved, options, context, rng, used)
    if (intervals) {
      return [intervals.easy, ...reserved, intervals.hard]
    }
  }

  const entries: BuiltEntry[] = []
  const patterns = template.slots.flatMap((slot) => slot.patterns)

  const warmup = warmupBlock(
    patterns.length > 0 ? patterns : [template.key === 'easy-cardio' ? 'cardio' : 'mobility'],
    options,
    rng,
    inWarmup,
  )
  entries.push({ kind: 'warmup', block: warmup })
  // The warm-up belongs to the routine too: slots never repeat its exercises.
  for (const exercise of warmup.kind === 'circuit' ? warmup.exercises : []) {
    used.add(exercise.exercise)
  }
  // Balance is best done fresh, before power and lifts.
  entries.push(...reserved)

  // Picked before the slots, so they never repeat it.
  const power = template.groundedPower
    ? ((template.agility ? agilityBlock(template, options, context, used) : null) ??
      groundedPowerBlock(template, options, context, used))
    : template.power
      ? powerBlock(options, context, rng, used)
      : null
  if (power) {
    entries.push({ kind: 'power', block: power })
  }

  if (template.style === 'circuit') {
    entries.push({
      kind: 'slot',
      role: 'secondary',
      block: conditioningCircuit(template, options, context, rng, used, notes),
    })
  } else {
    for (const slot of template.slots) {
      const entry = pickExercise(slot, options, context, rng, used, notes, workIds(entries))
      if (!entry) {
        if (!slot.optional) {
          notes.push({ code: 'slot-dropped', detail: slot.patterns[0] })
        }
        continue
      }

      used.add(entry.id)
      entries.push({
        kind: 'slot',
        role: slot.role,
        keep: slot.keep,
        block: setsBlock(entry, slot.role, options),
      })
    }
  }

  if (template.finisher === 'amrap') {
    const finisher = finisherBlock(
      options,
      rng,
      new Set(entries.flatMap(({ block }) => blockExerciseIds(block))),
    )
    if (finisher) {
      entries.push({ kind: 'finisher', block: finisher })
    }
  }

  return entries
}

/** Closes a fitted day with easy cardio, when its template asks for it and there is room. */
export function addSteadyCardio(
  template: DayTemplate,
  fitted: BuiltEntry[],
  options: GeneratorOptions,
  context: GeneratorContext,
  rng: Rng,
  used: Set<string>,
): void {
  if (!template.steady) {
    return
  }

  const budgetSeconds = sessionBudgetSeconds(options.sessionMinutes)
  const maxSeconds = template.steady[options.experience === 'beginner' ? 'beginner' : 'experienced']
  const movement = intervalExerciseId(fitted)
  const entry = movement
    ? (exerciseCatalogById.get(movement) ?? null)
    : pickSteadyCardio(options, context, rng, used, Math.min(budgetSeconds, maxSeconds))
  const steady = entry ? steadyBlock(entry, fitted, budgetSeconds, maxSeconds) : null
  if (entry && steady) {
    used.add(entry.id)
    fitted.push({ kind: 'steady', block: steady })
  }
}

/** A slot for any core exercise, not one that names its muscles or exercises. */
function isOpenCoreSlot({ patterns, focus, onlyIds }: Slot): boolean {
  return patterns.length === 1 && patterns[0] === 'core' && !focus && !onlyIds
}

/** Gives the core slot to rotation and side work, unless the answers leave none. */
function withTrunkTurn(slots: Slot[], options: GeneratorOptions): Slot[] {
  const cap = LEVEL_CAPS[options.experience]
  return slots.map((slot) => {
    const turn = { ...slot, onlyIds: rotationAndSideIds }
    return isOpenCoreSlot(slot) && candidatesFor(turn, options, cap).length > 0 ? turn : slot
  })
}

/**
 * The routine whose core work is rotation, when two or more of the week have some: the last one, so
 * the first keeps its plank or leg raise. Null when there is only one, which stays open to anything.
 */
function trunkTurnTemplate(week: readonly string[], options: GeneratorOptions): string | null {
  const withCore = [...new Set(week)].filter((key) => {
    const slots = descriptionKey(key) === 'sport' ? sportDaySlots(options) : undefined
    return (slots ?? dayTemplates[key]?.slots ?? []).some(isOpenCoreSlot)
  })
  return withCore.length > 1 ? (withCore.at(-1) ?? null) : null
}

/** Easy minutes before intervals that follow the strength work, when the body is warm already. */
const CLOSING_EASY_START_SECONDS = 3 * 60

function steadyEntry(exercise: string, seconds: number): BuiltEntry {
  return { kind: 'steady', block: { kind: 'sets', sets: 1, restSeconds: 0, exercise, seconds } }
}

/**
 * Intervals to close a strength day, the longest first. Empty when the answers leave nothing to go
 * hard on: flat walking is not, and the user may not be ready to run for so long.
 */
function closingIntervals(
  options: GeneratorOptions,
  context: GeneratorContext,
  rng: Rng,
  used: ReadonlySet<string>,
): BuiltEntry[][] {
  const drawn = pickSteadyCardio(options, context, rng, new Set([...used, 'walking']))
  return !drawn || drawn.id === 'walking'
    ? []
    : intervalVersions(drawn, options, context).map((hard) => [
        steadyEntry(drawn.id, CLOSING_EASY_START_SECONDS),
        hard,
      ])
}

/**
 * Fits the strength work of a general fitness day to the time that its opening block and its cardio
 * leave. A day without cardio of its own takes some when there is time left.
 */
function fitFitnessDay(
  day: FitnessDay,
  entries: readonly BuiltEntry[],
  options: GeneratorOptions,
  context: GeneratorContext,
  used: Set<string>,
  notes: GeneratorNote[],
): BuiltEntry[] {
  const budget = sessionBudgetSeconds(options.sessionMinutes)
  const cardioSeconds = fitnessCardioSeconds(options.sessionMinutes, options.otherCardio)
  // A stream of its own, so the strength work comes out the same with and without cardio.
  const rng = createRng(hashString(`cardio:${context.seed}:${[...used].join()}`))
  const power = entries.filter(({ kind }) => kind === 'power')
  const intervals = day.cardio === 'intervals' ? closingIntervals(options, context, rng, used) : []
  const easy =
    cardioSeconds > 0 && intervals.length === 0
      ? pickSteadyCardio(options, context, rng, used, cardioSeconds)
      : null
  const shortest = intervals[intervalsByLevel[options.experience].length - 1]
  const closing = shortest ?? (easy && day.cardio ? [steadyEntry(easy.id, cardioSeconds)] : [])

  const fitAround = (kept: BuiltEntry[], fitNotes: GeneratorNote[]) =>
    fitDay(
      // fitDay lowers set counts in place.
      structuredClone(entries.filter(({ kind }) => kind !== 'power')),
      budget - estimateEntries(kept) - kept.length * MIN_BLOCK_LEAD_IN_SECONDS,
      fitNotes,
    )
  let opening = power
  const tooLong: GeneratorNote[] = []
  let strength = fitAround([...opening, ...closing], tooLong)
  // The only short day of a week cannot hold everything: strength and cardio come first.
  if (tooLong.length > 0) {
    opening = []
    strength = fitAround(closing, notes)
  }
  const lifts = strength.findIndex(({ kind }) => kind === 'slot')
  const at = lifts < 0 ? strength.length : lifts
  const fitted = [...strength.slice(0, at), ...opening, ...strength.slice(at)]

  const longest = intervals.find((version) => estimateEntries([...fitted, ...version]) <= budget)
  fitted.push(...(longest ?? closing))
  if (easy && closing.length === 0) {
    const spare = steadyBlock(easy, fitted, budget, cardioSeconds)
    if (spare) {
      fitted.push({ kind: 'steady', block: spare })
    }
  }
  for (const id of fitted.flatMap(({ block }) => blockExerciseIds(block))) {
    used.add(id)
  }
  return fitted
}

function buildDay(
  templateKey: string,
  dayOptions: GeneratorOptions,
  context: GeneratorContext,
  rng: Rng,
  used: Set<string>,
  notes: GeneratorNote[],
  weekTemplates: readonly string[],
  turnsTrunk: boolean,
  fitnessDay: FitnessDay | undefined,
): PlanSourceRoutine<PlanSourceBlock> {
  const base = dayTemplates[templateKey] ?? (dayTemplates['full-body-a'] as DayTemplate)
  const sportDay = descriptionKey(templateKey) === 'sport'
  const sportSlots = sportDay ? sportDaySlots(dayOptions) : undefined
  // Some sports ask for balance on every sport day. In the warm-up it takes no time from the lifts.
  const balanceInWarmup =
    sportDay &&
    dayOptions.balance === undefined &&
    balanceSports.some((sport) => sport === dayOptions.sport)
  const options = balanceInWarmup ? { ...dayOptions, balance: true } : dayOptions
  const slots = sportSlots ?? base.slots
  const skill = fitnessDay?.skill
  const template: DayTemplate = {
    ...base,
    slots: turnsTrunk ? withTrunkTurn(slots, options) : slots,
    // Two blocks before the lifts take too much of a short session.
    balanceInWarmup:
      balanceInWarmup || (skill != null && options.sessionMinutes < TWO_SKILL_BLOCKS_MINUTES),
    ...(skill ? { groundedPower: true, ...skill } : {}),
  }
  // A day that has a B twin in the week is named "A".
  const hasTwin = weekTemplates.includes(`${templateKey}-b`)
  const name = context.t(`planGenerator.routines.${hasTwin ? `${templateKey}-a` : templateKey}`)
  const entries = buildDayEntries(template, options, context, rng, used, notes)
  const fitted = fitnessDay
    ? fitFitnessDay(fitnessDay, entries, options, context, used, notes)
    : fitDay(entries, sessionBudgetSeconds(options.sessionMinutes), notes)
  addSteadyCardio(template, fitted, options, context, rng, used)

  const blocks = fitted.map(({ block }) => block)
  const powerIds = fitted.flatMap(({ kind, block }) =>
    kind === 'power' ? blockExerciseIds(block) : [],
  )

  return {
    name,
    description: routineDescription(
      templateKey,
      options,
      context,
      blocks,
      powerIds.length === 0
        ? ''
        : context.t(fitnessDay ? skillTextKey(powerIds) : 'planGenerator.progression.power'),
    ),
    blocks,
  }
}

/**
 * Power needs fresh legs: at most two of the sport days keep it, as far apart as the week allows
 * and never back to back (Sunday and Monday are). The others become B days, without it.
 */
function spreadPowerDays(
  days: { weekday: number; item: string }[],
): { weekday: number; item: string }[] {
  const weekdays = days.filter(({ item }) => item === 'sport').map(({ weekday }) => weekday)
  let kept = weekdays.slice(0, 1)
  let widest = 1

  weekdays.forEach((first, index) => {
    for (const second of weekdays.slice(index + 1)) {
      const gap = weekdayGap(first, second)
      if (gap > widest) {
        widest = gap
        kept = [first, second]
      }
    }
  })

  return days.map((day) =>
    day.item === 'sport' && !kept.includes(day.weekday) ? { ...day, item: 'sport-b' } : day,
  )
}

/**
 * Builds a weekly plan source from a few answers. Pure and seeded: the same
 * options and seed always give the same plan.
 */
function balanceDays(options: GeneratorOptions, context: GeneratorContext): number {
  const hasSkillBlock = options.goal === 'fitness' && options.sessionMinutes >= SKILL_BLOCK_MINUTES
  const share = balanceShare(options.balance, context.age, hasSkillBlock)
  return Math.round(share * options.weekdays.length)
}

/**
 * The days of the week with balance work, spread out: every other day first, so that a bigger share
 * keeps the days of a smaller one.
 */
function balanceTemplates(
  week: readonly string[],
  options: GeneratorOptions,
  context: GeneratorContext,
): Set<string> {
  const wanted = balanceDays(options, context)
  const chosen = new Set<string>()
  const order = [...week.filter((_, i) => i % 2 === 0), ...week.filter((_, i) => i % 2 === 1)]
  for (const template of order) {
    // Days with the same routine all have it.
    if (week.filter((item) => chosen.has(item)).length >= wanted) {
      break
    }
    chosen.add(template)
  }
  return chosen
}

export function generatePlan(
  rawOptions: GeneratorOptions,
  context: GeneratorContext,
): { source: PlanSource<PlanSourceBlock>; notes: GeneratorNote[] } {
  const options = withJumpLimits(normalizeOptions(rawOptions), context)
  const notes: GeneratorNote[] = []

  if (context.useLibrary) {
    const match = matchLibraryPlan(options, context)
    if (match) {
      return {
        source: {
          planSourceVersion: 1,
          name: localizedText(match.name, context.language),
          description: localizedText(match.description, context.language),
          days: mapRotation(match.rotation, options.weekdays).map(({ weekday, item }) => ({
            weekday,
            library: item,
          })),
          routines: [],
        },
        notes: [{ code: 'library-plan', detail: localizedText(match.name, context.language) }],
      }
    }
  }

  const rng = createRng(context.seed)
  const templates = chooseTemplates(options, notes)
  const mapped = spreadPowerDays(mapRotation(templates, options.weekdays))
  const weekTemplates = mapped.map(({ item }) => item)
  const withBalance = balanceTemplates(weekTemplates, options, context)
  const turnsTrunk = trunkTurnTemplate(weekTemplates, options)
  const joined = fitnessWeek(mapped, options, context)
  const used = new Set<string>()
  const routines: PlanSourceRoutine<PlanSourceBlock>[] = []
  const routineByTemplate = new Map<string, PlanSourceRoutine<PlanSourceBlock>>()

  const days = mapped.map(({ weekday, item }) => {
    let routine = routineByTemplate.get(item)
    if (!routine) {
      const dayOptions = withBalance.has(item) ? { ...options, balance: true } : options
      routine = buildDay(
        item,
        dayOptions,
        context,
        rng,
        used,
        notes,
        weekTemplates,
        item === turnsTrunk,
        joined.get(item),
      )
      routineByTemplate.set(item, routine)
      routines.push(routine)
    }

    return { weekday, routine: routine.name }
  })

  const uniqueNotes = notes.filter(
    (note, index) =>
      notes.findIndex(
        (candidate) => candidate.code === note.code && candidate.detail === note.detail,
      ) === index,
  )

  return {
    source: {
      planSourceVersion: 1,
      name: context.t(`planGenerator.planNames.${options.goal}`),
      description: context.t(
        joinsQualities(options) && options.otherCardio !== 'plenty'
          ? 'planGenerator.fitnessDescription'
          : 'planGenerator.planDescription',
        { days: options.weekdays.length },
      ),
      days,
      routines,
    },
    notes: uniqueNotes,
  }
}

/** Seeds to try before accepting that a day has no other exercises to offer. */
const REGENERATE_ATTEMPTS = 8

/**
 * Rebuilds one weekday with a new seed, keeping the rest of the week. The new
 * routine gets a numbered name when another day already uses it. Returns the
 * same source when the answers leave no other exercises for the day.
 */
export function regenerateDay(
  source: PlanSource,
  weekday: number,
  options: GeneratorOptions,
  context: GeneratorContext,
): PlanSource {
  const oldDay = source.days.find((day) => day.weekday === weekday)
  const oldName = oldDay && 'routine' in oldDay ? oldDay.routine : null
  const oldBlocks = JSON.stringify(
    source.routines.find((routine) => routine.name === oldName)?.blocks,
  )

  let freshRoutine: PlanSourceRoutine | undefined
  for (let attempt = 1; attempt <= REGENERATE_ATTEMPTS && !freshRoutine; attempt += 1) {
    const fresh = generatePlan(options, {
      ...context,
      seed: context.seed + attempt * 7919,
      useLibrary: false,
    }).source
    const freshDay = fresh.days.find((day) => day.weekday === weekday)
    const freshName = freshDay && 'routine' in freshDay ? freshDay.routine : null

    freshRoutine = fresh.routines.find(
      (routine) => routine.name === freshName && JSON.stringify(routine.blocks) !== oldBlocks,
    )
  }

  if (!freshRoutine) {
    return source
  }

  const otherNames = new Set(
    source.days.flatMap((day) =>
      day.weekday !== weekday && 'routine' in day && day.routine ? [day.routine] : [],
    ),
  )
  const name = numberedName(freshRoutine.name, (value) => otherNames.has(value))

  return {
    ...source,
    days: source.days.map((day) => (day.weekday === weekday ? { weekday, routine: name } : day)),
    // The replaced routine goes, unless another day still trains it.
    routines: [
      ...source.routines.filter(
        (routine) => routine.name !== oldName || otherNames.has(routine.name),
      ),
      { ...freshRoutine, name },
    ],
  }
}
