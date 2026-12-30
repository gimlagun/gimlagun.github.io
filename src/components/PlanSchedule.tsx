import { Fragment, useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useCopyRoutine } from '@/hooks/useCopyRoutine'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import type { Block } from '@/lib/blockModel'
import { exerciseCount } from '@/lib/blockHelpers'
import { exerciseName } from '@/lib/exerciseRef'
import { formatEstimate } from '@/lib/format'
import { isFromLibrary } from '@/lib/libraryVersion'
import { formatDateKey } from '@/lib/locale'
import {
  isoWeekday,
  planSlotDate,
  planWeek,
  planWeekIndex,
  type PlanSlotState,
} from '@/lib/planProgress'
import { moveDay } from '@/lib/planDays'
import type { PlanDay, TrainingPlan } from '@/lib/plans'
import type { WorkoutSession } from '@/lib/routines'
import { swapExercise } from '@/lib/swapExercise'
import { routineEstimate } from '@/lib/timeEstimate'
import { compactButton, compactPrimaryButton } from '@/lib/styles'
import { Chevron } from './Chevron'
import { ExerciseSwapPicker } from './ExerciseSwapPicker'
import { RoutineBlockSummary } from './RoutineBlockSummary'
import { RoutineStats } from './RoutineStats'

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const

/** A weekday move just made, kept above the rows so it survives the day turning into rest. */
type DayMove = { weekday: number; message: string; previous: PlanDay[]; written: PlanDay[] }

const sameDays = (first: PlanDay[], second: PlanDay[]) =>
  JSON.stringify(first) === JSON.stringify(second)

function PlanDayRow({
  plan,
  weekIndex,
  weekday,
  date,
  isToday,
  state,
  move,
  onMove,
  onUndoMove,
  onReplace,
}: {
  plan: TrainingPlan
  weekIndex: number | null
  weekday: number
  date: string | null
  isToday: boolean
  /** Where this week's slot stands, shown on phones in place of the week strip. */
  state: PlanSlotState['state'] | null
  /** The move made from this day, while it is still the plan's pattern. */
  move: DayMove | null
  onMove: (from: number, to: number) => void
  onUndoMove: () => void
  /** Puts another routine on every day of the plan that has this one. */
  onReplace: (routineId: string, by: string) => void
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { getRoutine, updateRoutine } = useRoutines()
  const copyRoutine = useCopyRoutine()
  const [copied, setCopied] = useState<{ id: string; original: string } | null>(null)
  const [open, setOpen] = useState(false)
  const [swapping, setSwapping] = useState<{ blockIndex: number; exerciseIndex: number } | null>(
    null,
  )
  const [swapped, setSwapped] = useState<{
    message: string
    blockIndex: number
    routineId: string
    previous: Block[]
    written: Block[]
  } | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const routineId = plan.days.find((day) => day.weekday === weekday)?.routineId ?? null
  const routine = routineId ? getRoutine(routineId) : undefined
  const fromLibrary = routine !== undefined && isFromLibrary(routine)
  const swapTarget =
    routine && swapping
      ? (() => {
          const block = routine.blocks[swapping.blockIndex]
          return block ? (block.exercises[swapping.exerciseIndex] ?? null) : null
        })()
      : null
  // The message only stands while the routine still holds what the swap wrote.
  const undoable =
    routine &&
    swapped &&
    swapped.routineId === routine.id &&
    JSON.stringify(routine.blocks) === JSON.stringify(swapped.written)
      ? swapped
      : null

  function swap(blockIndex: number, exerciseIndex: number, exerciseId: string) {
    const from = routine?.blocks[blockIndex]?.exercises[exerciseIndex]
    if (!routine || !from) {
      return
    }

    const blocks = swapExercise(routine.blocks, { blockIndex, exerciseIndex, exerciseId })
    updateRoutine(routine.id, { name: routine.name, description: routine.description, blocks })
    const swappedTo = blocks[blockIndex]?.exercises[exerciseIndex]
    setSwapped({
      message: t('plans.swapped', {
        from: exerciseName(from.ref, language),
        to: swappedTo ? exerciseName(swappedTo.ref, language) : '',
        routine: routine.name,
      }),
      blockIndex,
      routineId: routine.id,
      previous: routine.blocks,
      written: blocks,
    })
  }

  function undoSwap() {
    if (!routine || !undoable) {
      return
    }

    updateRoutine(routine.id, {
      name: routine.name,
      description: routine.description,
      blocks: undoable.previous,
    })
    setSwapped(null)
    panelRef.current?.focus({ preventScroll: true })
  }

  /** The user's own copy takes the place of the library routine on every day of this plan. */
  function copyForPlan() {
    if (!routine) {
      return
    }

    const copy = copyRoutine(routine)
    onReplace(routine.id, copy.id)
    setCopied({ id: copy.id, original: routine.name })
    panelRef.current?.focus({ preventScroll: true })
  }

  function undoMove() {
    onUndoMove()
    panelRef.current?.focus({ preventScroll: true })
  }

  // The day was moved from the end of a long panel, which now holds something else.
  const moveStatusRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (move) {
      panelRef.current?.focus({ preventScroll: true })
      moveStatusRef.current?.scrollIntoView({ block: 'center' })
    }
  }, [move])

  const moveStatus = move ? (
    <div
      ref={moveStatusRef}
      role="status"
      className="flex items-center justify-between gap-3 text-sm text-ink-muted"
    >
      <span>{move.message}</span>
      <button type="button" onClick={undoMove} className={compactButton}>
        {t('editor.undo')}
      </button>
    </div>
  ) : null

  return (
    <li className={isToday ? 'bg-accent-soft/40' : undefined}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-current={isToday ? 'date' : undefined}
        className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3 text-left transition-colors hover:bg-surface"
      >
        <span className="min-w-0">
          <span className="flex flex-wrap items-baseline gap-2">
            <span className="text-sm font-semibold">{t(`planWeek.weekdaysLong.${weekday}`)}</span>
            {date ? (
              <span className="text-xs text-ink-muted tabular-nums">
                {formatDateKey(date, { day: 'numeric', month: 'short' })}
              </span>
            ) : null}
            {isToday ? (
              <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
                {t('plans.todayTitle')}
              </span>
            ) : null}
          </span>
          <span className="block truncate text-sm text-ink-muted">
            {routineId ? (routine?.name ?? t('plans.missingRoutine')) : t('planWeek.rest')}
            {state ? <span className="sm:hidden"> · {t(`planWeek.states.${state}`)}</span> : null}
          </span>
        </span>
        <span className="flex items-center gap-2 text-xs text-ink-muted">
          {routine ? (
            <span className="tabular-nums">
              {t('plans.exerciseCount', { count: exerciseCount(routine.blocks) })} ·{' '}
              {formatEstimate(routineEstimate(routine.blocks))}
            </span>
          ) : null}
          <Chevron open={open} />
        </span>
      </button>

      {open ? (
        <div
          id={panelId}
          ref={panelRef}
          tabIndex={-1}
          className="flex flex-col gap-3 border-t border-line bg-surface px-4 py-4 focus:outline-none"
        >
          {moveStatus}
          {routine ? (
            <>
              <RoutineStats routine={routine} />
              {copied && copied.id === routine.id ? (
                <p role="status" className="text-sm text-ink-muted">
                  {t('plans.copied', { copy: routine.name, routine: copied.original })}
                </p>
              ) : null}
              {routine.blocks.map((block, blockIndex) => (
                <Fragment key={block.id}>
                  <RoutineBlockSummary
                    block={block}
                    swap={
                      plan.status === 'active' && !fromLibrary
                        ? {
                            options: plan.generator?.options ?? null,
                            onPick: (exerciseIndex) => setSwapping({ blockIndex, exerciseIndex }),
                            onUse: (exerciseIndex, exerciseId) =>
                              swap(blockIndex, exerciseIndex, exerciseId),
                          }
                        : undefined
                    }
                  />
                  {/* Next to what changed, so it is on screen in a long day. */}
                  {undoable?.blockIndex === blockIndex ? (
                    <div
                      role="status"
                      className="flex items-center justify-between gap-3 text-sm text-ink-muted"
                    >
                      <span>{undoable.message}</span>
                      <button type="button" onClick={undoSwap} className={compactButton}>
                        {t('editor.undo')}
                      </button>
                    </div>
                  ) : null}
                </Fragment>
              ))}
              <ExerciseSwapPicker
                exercise={swapTarget}
                options={plan.generator?.options ?? null}
                onClose={() => setSwapping(null)}
                onSelect={(exerciseId) => {
                  if (swapping) {
                    swap(swapping.blockIndex, swapping.exerciseIndex, exerciseId)
                  }
                }}
              />
              <div className="flex flex-wrap gap-2">
                {plan.status === 'active' ? (
                  <Link
                    to={
                      weekIndex !== null && date !== null && date >= plan.startDate
                        ? `/workout/${routine.id}?plan=${plan.id}&week=${weekIndex}&weekday=${weekday}`
                        : `/workout/${routine.id}`
                    }
                    className={compactPrimaryButton}
                  >
                    {t('routines.start')}
                  </Link>
                ) : null}
                <Link to={`/routines/${routine.id}`} className={compactButton}>
                  {t('plans.openRoutine')}
                </Link>
                {fromLibrary ? (
                  plan.status === 'active' ? (
                    <button type="button" onClick={copyForPlan} className={compactButton}>
                      {t('library.makeCopy')}
                    </button>
                  ) : null
                ) : (
                  <Link
                    to={`/routines/${routine.id}/edit?plan=${plan.id}&weekday=${weekday}`}
                    className={compactButton}
                  >
                    {t('routines.edit')}
                  </Link>
                )}
                {plan.status === 'active' ? (
                  <select
                    value=""
                    aria-label={`${t('plans.moveTo')} (${routine.name})`}
                    onChange={(event) => onMove(weekday, Number(event.target.value))}
                    className={`${compactButton} w-32 bg-surface-raised text-ink`}
                  >
                    <option value="">{t('plans.moveTo')}</option>
                    {WEEKDAYS.filter((to) => moveDay(plan.days, weekday, to) !== plan.days).map(
                      (to) => {
                        const other = plan.days.find((day) => day.weekday === to)?.routineId
                        const name = other
                          ? (getRoutine(other)?.name ?? t('plans.missingRoutine'))
                          : ''
                        return (
                          <option key={to} value={to}>
                            {t(`planWeek.weekdaysLong.${to}`)}
                            {name ? ` · ${name}` : ''}
                          </option>
                        )
                      },
                    )}
                  </select>
                ) : null}
              </div>
            </>
          ) : routineId ? (
            <>
              <p className="text-sm text-ink-muted">{t('plans.missingRoutineBody')}</p>
              <Link to={`/plans/${plan.id}/edit`} className={`${compactButton} self-start`}>
                {t('plans.edit')}
              </Link>
            </>
          ) : (
            <p className="text-sm text-ink-muted">{t('plans.restDayBody')}</p>
          )}
        </div>
      ) : null}
    </li>
  )
}

/** The plan's weekly pattern, expandable down to every block and exercise. */
export function PlanSchedule({
  plan,
  sessions,
  today,
}: {
  plan: TrainingPlan
  sessions: WorkoutSession[]
  today: string
}) {
  const { t } = useTranslation()
  const { updatePlan } = usePlans()
  const { getRoutine } = useRoutines()
  const [moved, setMoved] = useState<DayMove | null>(null)
  const weekIndex = planWeekIndex(plan, today)
  const todayWeekday = isoWeekday(today)
  const week = plan.status === 'active' ? planWeek(plan, sessions, today) : []

  /** Null when the slot says nothing, or this week ran on an older pattern that day. */
  function stateOf(weekday: number): PlanSlotState['state'] | null {
    const slot = week.find((entry) => entry.weekday === weekday)
    const routineId = plan.days.find((day) => day.weekday === weekday)?.routineId ?? null
    if (
      !slot ||
      slot.state === 'rest' ||
      (slot.state !== 'before' && slot.routineId !== routineId)
    ) {
      return null
    }

    return slot.state
  }

  function writeDays(days: PlanDay[]) {
    updatePlan(plan.id, {
      name: plan.name,
      description: plan.description,
      startDate: plan.startDate,
      days,
    })
  }

  function replaceRoutine(routineId: string, by: string) {
    writeDays(
      plan.days.map((day) => (day.routineId === routineId ? { ...day, routineId: by } : day)),
    )
  }

  function move(from: number, to: number) {
    const written = moveDay(plan.days, from, to)
    if (written === plan.days) {
      return
    }

    const routineOf = (days: PlanDay[], weekday: number) =>
      days.find((day) => day.weekday === weekday)?.routineId ?? null
    const nameOf = (id: string | null) =>
      id ? (getRoutine(id)?.name ?? t('plans.missingRoutine')) : ''
    const mine = nameOf(routineOf(plan.days, from))
    const theirs = routineOf(plan.days, to)
    writeDays(written)
    setMoved({
      weekday: from,
      message: theirs
        ? t('plans.movedTrade', { first: mine, second: nameOf(theirs) })
        : t('plans.moved', { routine: mine, day: t(`planWeek.weekdaysLong.${to}`) }),
      previous: plan.days,
      written,
    })
  }

  function undoMove() {
    if (moved && sameDays(plan.days, moved.written)) {
      writeDays(moved.previous)
    }
    setMoved(null)
  }

  const liveMove = moved && sameDays(plan.days, moved.written) ? moved : null

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-semibold tracking-tight">{t('plans.scheduleHeading')}</h2>
        {weekIndex !== null && week.length > 0 ? (
          <span className="text-sm text-ink-muted sm:hidden">
            {t('plans.weekOpen', { week: weekIndex })}
          </span>
        ) : null}
      </div>
      <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface-raised">
        {WEEKDAYS.map((weekday) => {
          const slotDate = weekIndex === null ? null : planSlotDate(plan, weekIndex, weekday)
          const date = slotDate !== null && slotDate >= plan.startDate ? slotDate : null

          return (
            <PlanDayRow
              key={weekday}
              plan={plan}
              weekIndex={weekIndex}
              weekday={weekday}
              date={date}
              isToday={weekday === todayWeekday && weekIndex !== null}
              state={stateOf(weekday)}
              move={liveMove?.weekday === weekday ? liveMove : null}
              onMove={move}
              onUndoMove={undoMove}
              onReplace={replaceRoutine}
            />
          )
        })}
      </ul>
    </section>
  )
}
