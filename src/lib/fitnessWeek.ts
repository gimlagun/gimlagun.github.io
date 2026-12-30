import {
  dayTemplates,
  JUMP_SHARE,
  SKILL_BLOCK_MINUTES,
  skillSharesBySport,
} from '@/data/planTemplates'
import type { SportId } from '@/data/exercises'
import { fitnessSkills } from './ageDials'
import type { GeneratorContext, GeneratorOptions } from './planGenerator'
import { createRng, hashString } from './random'

/** What a day of a general fitness plan has besides strength: docs/plan-generator.md, "General fitness". */
export type FitnessDay = {
  /** Opens with power, with jumps when they fit, or with quick feet. */
  skill: { jumps: boolean; agility: boolean } | null
  /** Closes with cardio, and the strength work is fitted to the time it leaves. */
  cardio: 'easy' | 'intervals' | null
}

/** Below this there is no room for intervals after the strength work. */
const INTERVAL_MINUTES = 45
const INTERVAL_DAYS = 3
const MAX_SKILL_DAYS = 2

/** Whether a weekly plan joins strength, cardio and power. Shorter sessions are strength only. */
export function joinsQualities({
  goal,
  sessionMinutes,
}: Pick<GeneratorOptions, 'goal' | 'sessionMinutes'>): boolean {
  return goal === 'fitness' && sessionMinutes >= SKILL_BLOCK_MINUTES
}

/** Whether the sports of the profile change how often the days open with quick feet. */
export function weekUsesSports(
  options: Pick<GeneratorOptions, 'goal' | 'sessionMinutes'>,
  sports: readonly SportId[],
): boolean {
  return joinsQualities(options) && sports.some((id) => skillSharesBySport[id]?.agility)
}

/** Days between two weekdays, over the weekend when that is shorter. */
export function weekdayGap(first: number, second: number): number {
  const days = Math.abs(second - first)
  return Math.min(days, 7 - days)
}

/** Whether the day opens with a leg exercise: full-body and leg days. */
function leadsWithLegs(key: string): boolean {
  return (dayTemplates[key]?.slots ?? []).some(
    ({ role, patterns }) =>
      role === 'main' && patterns.some((id) => ['squat', 'hinge', 'lunge'].includes(id)),
  )
}

type MappedDay = { weekday: number; item: string }

/**
 * The routines that open with power: on up to two leg or full-body days, as far apart as the week
 * allows and never back to back. One day is left without it, unless it is the only one.
 */
function skillRoutines(days: readonly MappedDay[]): string[] {
  const most = Math.min(MAX_SKILL_DAYS, Math.max(1, days.length - 1))
  const keys = [...new Set(days.map(({ item }) => item))].filter(leadsWithLegs)
  // Days with the same routine all have it, so whole routines are chosen.
  const choices = keys.flatMap((key, index) => [
    [key],
    ...keys.slice(index + 1).map((other) => [key, other]),
  ])
  let best: string[] = []
  let bestScore = 0
  for (const choice of choices) {
    const weekdays = days.filter(({ item }) => choice.includes(item)).map(({ weekday }) => weekday)
    const [first, second] = weekdays
    const gap = first !== undefined && second !== undefined ? weekdayGap(first, second) : 0
    if (weekdays.length > most || (second !== undefined && gap < 2)) {
      continue
    }
    const score = weekdays.length * 10 + gap
    if (score > bestScore) {
      best = choice
      bestScore = score
    }
  }
  return best
}

/** The routine that closes with intervals: one upper-body day, as far from hard leg work as can be. */
function intervalRoutine(
  days: readonly MappedDay[],
  { experience, sessionMinutes, otherCardio }: GeneratorOptions,
): string | null {
  if (
    experience === 'beginner' ||
    days.length < INTERVAL_DAYS ||
    sessionMinutes < INTERVAL_MINUTES ||
    otherCardio === 'some' ||
    otherCardio === 'plenty'
  ) {
    return null
  }
  const legDays = days.filter(({ item }) => leadsWithLegs(item))
  let best: string | null = null
  let widest = 0
  for (const { weekday, item } of days) {
    const once = days.filter((day) => day.item === item).length === 1
    const gap = Math.min(7, ...legDays.map((day) => weekdayGap(day.weekday, weekday)))
    if (once && item !== 'mobility' && gap > widest) {
      best = item
      widest = gap
    }
  }
  return best
}

/** What each routine of the week adds to its strength work, by template key. */
export function fitnessWeek(
  days: readonly MappedDay[],
  options: GeneratorOptions,
  context: Pick<GeneratorContext, 'seed' | 'age' | 'sports'>,
): Map<string, FitnessDay> {
  const week = new Map<string, FitnessDay>()
  if (!joinsQualities(options)) {
    return week
  }

  const skillKeys = skillRoutines(days)
  const intervals = intervalRoutine(days, options)
  const only = days.length === 1
  const draw = createRng(hashString(`skill:${context.seed}`)).next()
  const jumpDraw = createRng(hashString(`jumps:${context.seed}`)).next()

  for (const { item } of days) {
    const index = skillKeys.indexOf(item)
    // Half a turn apart, so that the two days do not train the same.
    const turn = (value: number) => (value + index / 2) % 1
    const skill =
      index < 0
        ? null
        : {
            // The balance work of a plan has days of its own.
            agility: fitnessSkills(turn(draw), false, context.age, context.sports).agility,
            jumps: turn(jumpDraw) < JUMP_SHARE,
          }
    week.set(item, {
      skill,
      cardio:
        item === 'mobility' || (skill && !only) ? null : item === intervals ? 'intervals' : 'easy',
    })
  }
  return week
}
