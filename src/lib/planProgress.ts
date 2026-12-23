import type { TrainingPlan } from './plans'
import type { WorkoutSession } from './routines'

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

/** 1-based week of the plan for a date, or null before the start and after the end. */
export function planWeekIndex(plan: TrainingPlan, today: string): number | null {
  if (!planHasStarted(plan, today)) {
    return null
  }

  const index = Math.floor(daysBetween(planWeekAnchor(plan), today) / 7) + 1
  return plan.weeks !== null && index > plan.weeks ? null : index
}

export function planIsFinished(plan: TrainingPlan, today: string): boolean {
  if (!planHasStarted(plan, today) || plan.weeks === null) {
    return false
  }

  return Math.floor(daysBetween(planWeekAnchor(plan), today) / 7) + 1 > plan.weeks
}

export function planSlotDate(plan: TrainingPlan, weekIndex: number, weekday: number): string {
  return addDays(planWeekAnchor(plan), (weekIndex - 1) * 7 + (weekday - 1))
}

function plannedRoutineId(plan: TrainingPlan, weekday: number): string | null {
  return plan.days.find((day) => day.weekday === weekday)?.routineId ?? null
}

export function sessionForSlot(
  sessions: WorkoutSession[],
  planId: string,
  weekIndex: number,
  weekday: number,
): WorkoutSession | undefined {
  return sessions.find(
    (session) =>
      session.plan?.planId === planId &&
      session.plan.weekIndex === weekIndex &&
      session.plan.weekday === weekday,
  )
}

export type PlanSlotState = {
  weekday: number
  routineId: string | null
  date: string
  state: 'done' | 'missed' | 'today' | 'upcoming' | 'rest'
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
    const routineId = plannedRoutineId(plan, weekday)
    const date = planSlotDate(plan, weekIndex, weekday)
    const done = sessionForSlot(sessions, plan.id, weekIndex, weekday) !== undefined

    let state: PlanSlotState['state']
    if (done) {
      state = 'done'
    } else if (date < plan.startDate) {
      // Days of the plan's first calendar week that predate the start date.
      state = 'rest'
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

export type PlanAdherence = { planned: number; done: number; rate: number }

/** How many planned workouts have passed and how many were actually logged. */
export function planAdherence(
  plan: TrainingPlan,
  sessions: WorkoutSession[],
  today: string,
): PlanAdherence {
  if (!planHasStarted(plan, today)) {
    return { planned: 0, done: 0, rate: 0 }
  }

  const elapsedWeeks = Math.floor(daysBetween(planWeekAnchor(plan), today) / 7) + 1
  const lastWeek = plan.weeks === null ? elapsedWeeks : Math.min(elapsedWeeks, plan.weeks)
  let planned = 0
  let done = 0

  for (let weekIndex = 1; weekIndex <= lastWeek; weekIndex += 1) {
    for (let weekday = 1; weekday <= 7; weekday += 1) {
      if (plannedRoutineId(plan, weekday) === null) {
        continue
      }

      const date = planSlotDate(plan, weekIndex, weekday)
      if (date < plan.startDate || date > today) {
        continue
      }

      planned += 1
      if (sessionForSlot(sessions, plan.id, weekIndex, weekday)) {
        done += 1
      }
    }
  }

  return { planned, done, rate: planned === 0 ? 0 : done / planned }
}

export type PlanNextSlot = { weekIndex: number; weekday: number }

/** First open planned slot from today on, looking a few weeks ahead. */
export function planNextSlot(
  plan: TrainingPlan,
  sessions: WorkoutSession[],
  today: string,
): PlanNextSlot | null {
  if (planIsFinished(plan, today)) {
    return null
  }

  const current = planWeekIndex(plan, today)
  const firstWeek = current ?? 1
  const lastWeek = plan.weeks === null ? firstWeek + 4 : Math.min(firstWeek + 4, plan.weeks)

  for (let weekIndex = firstWeek; weekIndex <= lastWeek; weekIndex += 1) {
    for (let weekday = 1; weekday <= 7; weekday += 1) {
      if (weekIndex === firstWeek && weekday < isoWeekday(today)) {
        continue
      }

      if (plannedRoutineId(plan, weekday) === null) {
        continue
      }

      const date = planSlotDate(plan, weekIndex, weekday)
      if (date < plan.startDate || date < today) {
        continue
      }

      if (!sessionForSlot(sessions, plan.id, weekIndex, weekday)) {
        return { weekIndex, weekday }
      }
    }
  }

  return null
}
