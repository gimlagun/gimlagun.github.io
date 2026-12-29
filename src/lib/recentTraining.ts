import { exerciseCatalogById, muscleWork } from '@/data/exercises'
import type { Block, Exercise } from '@/lib/blockModel'
import { amountTop } from '@/lib/blockHelpers'
import { catalogExercise } from '@/lib/exerciseRef'
import { daysBetween, localDateKey } from '@/lib/planProgress'
import type { PerformedItem, WorkoutSession } from '@/lib/routines'
import { targetSeconds } from '@/lib/timeAmounts'
import { regionOf, type Region } from '@/lib/sessionFit'

export type TrainedRegion = Exclude<Region, 'core'>

/** What the last seven days had, today included. */
export type TrainingWeek = {
  /** Days with work for the legs, a push or a pull. */
  strengthDays: number
  cardio: boolean
  mobility: boolean
}

/**
 * Calendar days since the last real work, 0 being today; absent when there is none. The week is
 * absent when nothing was trained in it.
 */
export type RecentTraining = Partial<Record<TrainedRegion, number>> & {
  week?: TrainingWeek
  /** How many of the last seven days worked each region; absent when there never was any training. */
  regionDays?: Record<TrainedRegion, number>
}

const WEEK_DAYS = 7
/** Easy cardio in a week that counts as having had some: about two endings of a general routine. */
const WEEK_CARDIO_SECONDS = 15 * 60

/** Cardio, or anything else worked for a time: holds and carries are strength work. */
function isIntervalWork(exercise: Exercise): boolean {
  const entry = catalogExercise(exercise.ref)
  return !entry || entry.pattern === 'cardio' || entry.metric === 'reps'
}

/**
 * Blocks that keep the heart up: against the clock, several exercises in a round, or intervals
 * of one, with at least as much work as rest or a distance to cover.
 */
function isConditioning(block: Block | undefined): boolean {
  if (!block) {
    return false
  }

  const { format, exercises } = block
  if (format.kind === 'amrap' || format.kind === 'forTime' || exercises.length >= 3) {
    return true
  }

  const [only] = exercises
  if (!only || exercises.length > 1 || !isIntervalWork(only)) {
    return false
  }

  return format.kind === 'timed'
    ? format.restSeconds <= format.workSeconds
    : format.kind === 'untilDone' && only.targets.some(({ metric }) => metric === 'distance')
}

/** What one session was, by what was done in it. */
function sessionKind(session: WorkoutSession) {
  const done = session.items.flatMap((item) => {
    const id = item.actual.value === 0 ? undefined : item.catalogId
    const exercise = id ? exerciseCatalogById.get(id) : undefined
    return exercise ? [{ item, exercise }] : []
  })
  const easy = done.filter(({ exercise }) => exercise.pattern === 'cardio')
  // Warm-ups are circuits too, of moves that are no work.
  const working = done.filter(({ exercise }) => exercise.pattern !== 'mobility')
  const hard = working.filter(({ item }) =>
    isConditioning(session.prescription.find(({ id }) => id === item.blockId)),
  )
  return {
    cardioSeconds: easy.reduce(
      (sum, { item, exercise }) =>
        sum +
        (item.actual.durationSeconds ??
          targetSeconds(
            {
              metric: item.target.metric,
              value: item.actual.value ?? amountTop(item.target.value) ?? 0,
            },
            exercise.paceSecondsPerMeter,
          )),
      0,
    ),
    conditioning: hard.length > working.length / 2,
    // A warm-up before a walk is not a mobility session.
    mobility: easy.length === 0 && done.length - working.length > done.length / 2,
  }
}

/** Null when the user never trained, which is not the same as a week without training. */
function regionDays(
  sessions: readonly WorkoutSession[],
  today: string,
): Record<TrainedRegion, number> | null {
  const worked = { lower: new Set<number>(), push: new Set<number>(), pull: new Set<number>() }
  let trained = false

  for (const session of sessions) {
    if (daysBetween(localDateKey(new Date(session.finishedAt)), today) < 0) {
      continue
    }
    const { cardioSeconds, conditioning, mobility } = sessionKind(session)
    trained ||= cardioSeconds > 0 || conditioning || mobility
    for (const item of session.items) {
      const region = workedRegion(item)
      const days = daysBetween(localDateKey(new Date(item.completedAt)), today)
      if (region && days >= 0) {
        trained = true
        if (days < WEEK_DAYS) {
          worked[region].add(days)
        }
      }
    }
  }

  return trained
    ? { lower: worked.lower.size, push: worked.push.size, pull: worked.pull.size }
    : null
}

function trainingWeek(sessions: readonly WorkoutSession[], today: string): TrainingWeek | null {
  const strengthDays = new Set<number>()
  let cardioSeconds = 0
  let conditioning = false
  let mobility = false
  let trained = false

  for (const session of sessions) {
    const days = daysBetween(localDateKey(new Date(session.finishedAt)), today)
    if (days < 0 || days >= WEEK_DAYS) {
      continue
    }
    const kind = sessionKind(session)
    cardioSeconds += kind.cardioSeconds
    conditioning ||= kind.conditioning
    mobility ||= kind.mobility
    trained ||= kind.cardioSeconds > 0 || kind.conditioning || kind.mobility
    for (const item of session.items) {
      const day = daysBetween(localDateKey(new Date(item.completedAt)), today)
      if (day >= 0 && day < WEEK_DAYS && workedRegion(item)) {
        strengthDays.add(day)
        trained = true
      }
    }
  }

  return trained
    ? {
        strengthDays: strengthDays.size,
        cardio: conditioning || cardioSeconds >= WEEK_CARDIO_SECONDS,
        mobility,
      }
    : null
}

/** The region an item gave real work; null for a set logged with nothing done. */
function workedRegion(item: PerformedItem): TrainedRegion | null {
  const id = item.actual.value === 0 ? undefined : item.catalogId
  const exercise = id ? exerciseCatalogById.get(id) : undefined
  if (!exercise || !muscleWork(exercise).some(({ level }) => level >= 2)) {
    return null
  }
  const region = regionOf(exercise)
  return region === 'core' ? null : region
}

export function recentTraining(sessions: readonly WorkoutSession[], now: Date): RecentTraining {
  const today = localDateKey(now)
  const recent: RecentTraining = {}

  for (const session of sessions) {
    for (const item of session.items) {
      const region = workedRegion(item)
      const days = daysBetween(localDateKey(new Date(item.completedAt)), today)
      if (region && days >= 0) {
        recent[region] = Math.min(days, recent[region] ?? days)
      }
    }
  }

  const week = trainingWeek(sessions, today)
  const days = regionDays(sessions, today)
  return {
    ...recent,
    ...(week ? { week } : {}),
    ...(days === null ? {} : { regionDays: days }),
  }
}
