import type { PlanDay, PlanDayChange, TrainingPlan } from './plans'
import type { SessionPlanContext, WorkoutSession } from './routines'

const DAY_MS = 86_400_000

function parseDateKey(dateKey: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey)
  if (!match) {
    return null
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null
  }

  return { year, month, day }
}

function toTimestamp(dateKey: string): number | null {
  const parsed = parseDateKey(dateKey)
  return parsed ? Date.UTC(parsed.year, parsed.month - 1, parsed.day) : null
}

function fromTimestamp(timestamp: number): string {
  const date = new Date(timestamp)
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Today as a local date key. Never derive the key from an ISO string (that is UTC). */
export function localDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addDays(dateKey: string, days: number): string {
  const timestamp = toTimestamp(dateKey)
  return timestamp === null ? dateKey : fromTimestamp(timestamp + days * DAY_MS)
}

export function daysBetween(from: string, to: string): number {
  const start = toTimestamp(from)
  const end = toTimestamp(to)
  return start === null || end === null ? 0 : Math.round((end - start) / DAY_MS)
}

export function isoWeekday(dateKey: string): number {
  const timestamp = toTimestamp(dateKey)
  if (timestamp === null) {
    return 1
  }

  const day = new Date(timestamp).getUTCDay()
  return day === 0 ? 7 : day
}

/** Monday of the calendar week containing the plan's start date. */
export function planWeekAnchor(plan: Pick<TrainingPlan, 'startDate'>): string {
  return addDays(plan.startDate, 1 - isoWeekday(plan.startDate))
}

export function planHasStarted(plan: TrainingPlan, today: string): boolean {
  return daysBetween(plan.startDate, today) >= 0
}

/** 1-based week of the plan for a date, or null before the start. The plan has no end. */
export function planWeekIndex(plan: TrainingPlan, today: string): number | null {
  if (!planHasStarted(plan, today)) {
    return null
  }

  return Math.floor(daysBetween(planWeekAnchor(plan), today) / 7) + 1
}

export function planSlotDate(plan: TrainingPlan, weekIndex: number, weekday: number): string {
  return addDays(planWeekAnchor(plan), (weekIndex - 1) * 7 + (weekday - 1))
}

/** The weekly pattern that applies to a date: day changes never reach back. */
export function planDaysOn(plan: TrainingPlan, date: string): PlanDay[] {
  return plan.dayHistory?.find((change) => date < change.until)?.days ?? plan.days
}

export function plannedRoutineId(plan: TrainingPlan, date: string): string | null {
  const weekday = isoWeekday(date)
  return planDaysOn(plan, date).find((day) => day.weekday === weekday)?.routineId ?? null
}

/** When an archived plan was archived; older ones only know their last update. */
export function planArchiveDate(plan: TrainingPlan): string | null {
  return plan.status === 'archived'
    ? (plan.archivedAt ?? localDateKey(new Date(plan.updatedAt)))
    : null
}

/** The last day the plan counts: today, or the day it was archived. */
export function planEndDay(plan: TrainingPlan, today: string): string {
  const archived = planArchiveDate(plan)
  return archived !== null && archived < today ? archived : today
}

function samePattern(a: PlanDay[], b: PlanDay[]): boolean {
  const pattern = (days: PlanDay[]) =>
    [1, 2, 3, 4, 5, 6, 7]
      .map((weekday) => days.find((day) => day.weekday === weekday)?.routineId ?? '')
      .join('|')
  return pattern(a) === pattern(b)
}

/** The history to keep when a plan's days are about to become `days`. */
export function dayHistoryAfterEdit(
  plan: TrainingPlan,
  days: PlanDay[],
  today: string,
): PlanDayChange[] | undefined {
  const archived = planArchiveDate(plan)
  // Everything before the cutoff keeps the old pattern.
  const cutoff = archived === null ? today : addDays(archived, 1)
  const history = plan.dayHistory ?? []

  if (
    cutoff <= plan.startDate ||
    samePattern(plan.days, days) ||
    history.some((change) => change.until >= cutoff)
  ) {
    return plan.dayHistory
  }

  return [...history, { until: cutoff, days: plan.days }]
}

/** The history to keep when a plan is restored: nothing was planned while it was archived. */
export function dayHistoryAfterRestore(
  plan: TrainingPlan,
  today: string,
): PlanDayChange[] | undefined {
  const archived = planArchiveDate(plan)
  if (archived === null || addDays(archived, 1) >= today) {
    return plan.dayHistory
  }

  return [
    ...(plan.dayHistory ?? []).filter((change) => change.until <= archived),
    { until: addDays(archived, 1), days: planDaysOn(plan, archived) },
    { until: today, days: [] },
  ]
}

/** What a workout started for a plan slot records. */
export function planSlotContext(
  plan: TrainingPlan,
  weekIndex: number,
  weekday: number,
): SessionPlanContext {
  return {
    planId: plan.id,
    planName: plan.name,
    weekIndex,
    weekday,
    date: planSlotDate(plan, weekIndex, weekday),
  }
}

/**
 * Gives older sessions of a plan the date of their slot. Call it with the plan
 * as it was before its start date moves. Null when there is nothing to change.
 */
export function stampSessionDates(
  sessions: WorkoutSession[],
  plan: TrainingPlan,
): WorkoutSession[] | null {
  let changed = false
  const stamped = sessions.map((session) => {
    if (session.plan?.planId !== plan.id || session.plan.date !== undefined) {
      return session
    }

    changed = true
    const date = planSlotDate(plan, session.plan.weekIndex, session.plan.weekday)
    return { ...session, plan: { ...session.plan, date } }
  })

  return changed ? stamped : null
}

export function sessionForSlot(
  sessions: WorkoutSession[],
  plan: TrainingPlan,
  weekIndex: number,
  weekday: number,
): WorkoutSession | undefined {
  const date = planSlotDate(plan, weekIndex, weekday)

  return sessions.find((session) => {
    if (session.plan?.planId !== plan.id) {
      return false
    }

    return session.plan.date === undefined
      ? session.plan.weekIndex === weekIndex && session.plan.weekday === weekday
      : session.plan.date === date
  })
}

export type PlanSlotState = {
  weekday: number
  routineId: string | null
  date: string
  state: 'done' | 'missed' | 'today' | 'upcoming' | 'rest' | 'before'
}

/** The seven days of the plan's current calendar week. Empty before the start or after the end. */
export function planWeek(
  plan: TrainingPlan,
  sessions: WorkoutSession[],
  today: string,
): PlanSlotState[] {
  const weekIndex = planWeekIndex(plan, today)
  if (weekIndex === null) {
    return []
  }

  return Array.from({ length: 7 }, (_, index) => {
    const weekday = index + 1
    const date = planSlotDate(plan, weekIndex, weekday)
    const routineId = plannedRoutineId(plan, date)
    const done = sessionForSlot(sessions, plan, weekIndex, weekday) !== undefined

    let state: PlanSlotState['state']
    if (done) {
      state = 'done'
    } else if (date < plan.startDate) {
      // Days of the plan's first calendar week that predate the start date.
      state = 'before'
    } else if (routineId === null) {
      state = 'rest'
    } else if (date < today) {
      state = 'missed'
    } else if (date === today) {
      state = 'today'
    } else {
      state = 'upcoming'
    }

    return { weekday, routineId, date, state }
  })
}

/** Today's slot when the plan is running and has a routine scheduled today. */
export function planTodaySlot(
  plan: TrainingPlan,
  sessions: WorkoutSession[],
  today: string,
): PlanSlotState | null {
  const slot = planWeek(plan, sessions, today).find((entry) => entry.weekday === isoWeekday(today))
  return slot && slot.routineId !== null ? slot : null
}

export type PlanMissedSlot = { weekIndex: number; weekday: number; routineId: string }

/** The last planned slot before today, if it was not done. Looks one week back. */
export function planMissedSlot(
  plan: TrainingPlan,
  sessions: WorkoutSession[],
  today: string,
): PlanMissedSlot | null {
  for (let offset = 1; offset <= 7; offset += 1) {
    const date = addDays(today, -offset)
    const weekIndex = planWeekIndex(plan, date)
    if (weekIndex === null) {
      return null
    }

    const routineId = plannedRoutineId(plan, date)
    if (routineId === null) {
      continue
    }

    const weekday = isoWeekday(date)
    return sessionForSlot(sessions, plan, weekIndex, weekday)
      ? null
      : { weekIndex, weekday, routineId }
  }

  return null
}

export type PlanAdherence = { planned: number; done: number; rate: number }

/** How many planned workouts have passed and how many were actually logged. */
export function planAdherence(
  plan: TrainingPlan,
  sessions: WorkoutSession[],
  today: string,
): PlanAdherence {
  const end = planEndDay(plan, today)
  if (!planHasStarted(plan, end)) {
    return { planned: 0, done: 0, rate: 0 }
  }

  const elapsedWeeks = Math.floor(daysBetween(planWeekAnchor(plan), end) / 7) + 1
  let planned = 0
  let done = 0

  for (let weekIndex = 1; weekIndex <= elapsedWeeks; weekIndex += 1) {
    for (let weekday = 1; weekday <= 7; weekday += 1) {
      const date = planSlotDate(plan, weekIndex, weekday)
      if (date < plan.startDate || date > end || plannedRoutineId(plan, date) === null) {
        continue
      }

      planned += 1
      if (sessionForSlot(sessions, plan, weekIndex, weekday)) {
        done += 1
      }
    }
  }

  return { planned, done, rate: planned === 0 ? 0 : done / planned }
}

export type PlanNextSlot = { weekIndex: number; weekday: number; date: string; routineId: string }

/** First open planned slot from today on, looking a few weeks ahead. Null when archived. */
export function planNextSlot(
  plan: TrainingPlan,
  sessions: WorkoutSession[],
  today: string,
): PlanNextSlot | null {
  if (plan.status === 'archived') {
    return null
  }

  const firstWeek = planWeekIndex(plan, today) ?? 1

  for (let weekIndex = firstWeek; weekIndex <= firstWeek + 4; weekIndex += 1) {
    for (let weekday = 1; weekday <= 7; weekday += 1) {
      const date = planSlotDate(plan, weekIndex, weekday)
      if (date < plan.startDate || date < today) {
        continue
      }

      const routineId = plannedRoutineId(plan, date)
      if (routineId !== null && !sessionForSlot(sessions, plan, weekIndex, weekday)) {
        return { weekIndex, weekday, date, routineId }
      }
    }
  }

  return null
}
