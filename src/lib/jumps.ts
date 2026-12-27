import {
  jumpClimb,
  jumpLadder,
  groundedPowerIds,
  type EaseOnArea,
  type ExperienceLevel,
} from '@/data/planTemplates'
import { ageDials } from './ageDials'
import { daysBetween, localDateKey } from './planProgress'
import type { WorkoutSession } from './routines'

/** What the finished sessions say about jumping: docs/routine-generator.md, "The jump ladder". */
export type JumpHistory = {
  /** The highest step of each recent session with power work, 0 for power without jumps. */
  steps: number[]
  /** Days since the last jumps, today being 0; null when there are none. */
  restDays: number | null
  /** Sessions with jumps in the last seven days. */
  lastWeek: number
}

/** Older sessions no longer count: who stopped jumping starts lower again. */
const HISTORY_DAYS = 84

const stepsById = new Map(Object.entries(jumpLadder).map(([id, { step }]) => [id, step]))

export function ladderStep(id: string): number | undefined {
  return stepsById.get(id)
}

export function jumpHistory(sessions: readonly WorkoutSession[], now: Date): JumpHistory {
  const today = localDateKey(now)
  const history: JumpHistory = { steps: [], restDays: null, lastWeek: 0 }

  for (const session of sessions) {
    const days = daysBetween(localDateKey(new Date(session.finishedAt)), today)
    if (days < 0 || days > HISTORY_DAYS) {
      continue
    }
    const steps = session.items.flatMap(({ actual, catalogId }) => {
      // A set logged with nothing done is not work.
      if (!catalogId || actual.value === 0) {
        return []
      }
      return ladderStep(catalogId) ?? (groundedPowerIds.includes(catalogId) ? 0 : [])
    })
    if (steps.length === 0) {
      continue
    }

    const step = Math.max(...steps)
    history.steps.push(step)
    if (step > 0) {
      history.restDays = Math.min(days, history.restDays ?? days)
      history.lastWeek += days < 7 ? 1 : 0
    }
  }

  return history
}

export type JumpAnswers = { experience: ExperienceLevel; easeOn: readonly EaseOnArea[] }

/** The highest step that the level and the sore areas ever allow. */
function mostJumps({ experience, easeOn }: JumpAnswers): number {
  if (easeOn.includes('jumping') || easeOn.includes('knees')) {
    return 0
  }
  const { last } = jumpClimb[experience]
  return easeOn.includes('lower-back') ? Math.min(1, last) : last
}

/**
 * The highest step of the ladder that suits the user. The level and the age set the first one, and
 * enough sessions on a step open the next, up to the last of the level.
 */
export function jumpStep(
  answers: JumpAnswers,
  age: number | null | undefined,
  history: JumpHistory | undefined,
): number {
  const most = mostJumps(answers)
  const dials = ageDials(age)
  let step = Math.min(jumpClimb[answers.experience].first, dials.firstJumpStep, most)
  const reached = (from: number) => (history?.steps ?? []).filter((done) => done >= from).length
  for (let from = 0; from < most; from += 1) {
    if (reached(from) >= dials.sessionsPerJumpStep) {
      step = Math.max(step, from + 1)
    }
  }
  return step
}

/** For ready-made work: its author chose the jumps for a level, so only the age holds it back. */
export function readyMadeJumpStep(
  answers: JumpAnswers,
  { age, jumps }: { age?: number | null; jumps?: JumpHistory },
): number {
  return Math.max(
    jumpStep(answers, age, jumps),
    Math.min(mostJumps(answers), ageDials(age).firstJumpStep),
  )
}

/** Two days a week at most, never two in a row. */
export function restedForJumps(history: JumpHistory | undefined): boolean {
  return !history || ((history.restDays ?? 2) >= 2 && history.lastWeek < 2)
}

/** From this age on, whoever has no jumps yet starts without long bouts of bouncing either. */
const EASY_START_AGE = 65

/** The answers with what the ladder allows, for picking exercises. Never stored. */
export function withJumpLimits<T extends JumpAnswers>(
  options: T,
  { age, jumps }: { age?: number | null; jumps?: JumpHistory },
): T & { jumpStep: number; noImpact: boolean } {
  const step = jumpStep(options, age, jumps)
  return { ...options, jumpStep: step, noImpact: step === 0 && (age ?? 0) >= EASY_START_AGE }
}
