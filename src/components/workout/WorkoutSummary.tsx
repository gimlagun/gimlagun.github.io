import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { SessionSets } from '@/components/SessionSets'
import { ConfirmResults } from '@/components/workout/ConfirmResults'
import { BlockTimesList } from '@/components/workout/BlockTimesList'
import { ImprovementsList } from '@/components/workout/ImprovementsList'
import { RepeatWeekly } from '@/components/workout/RepeatWeekly'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { useToday } from '@/hooks/useToday'
import { formatDuration } from '@/lib/format'
import { loadLoggedResults, loggedResultItems } from '@/lib/loggedResults'
import { planNextSlot, planSlotContext } from '@/lib/planProgress'
import {
  loadSessions,
  saveSessions,
  type Routine,
  type SessionPlanContext,
  type WorkoutSession,
} from '@/lib/routines'
import { applySessionLoads, changedLoads } from '@/lib/workout'
import type { AssignableSlot, FinishedWorkout } from '@/lib/workoutSessionContext'
import { compactPrimaryButton, inputField, primaryButton, secondaryButton } from '@/lib/styles'

export function WorkoutSummary({
  finished,
  savedRoutine,
  assignSlots,
  offerRepeat,
  onChange,
  onBack,
}: {
  finished: FinishedWorkout
  /** The routine as it is saved now; null when it was deleted. */
  savedRoutine: Routine | undefined
  assignSlots: AssignableSlot[]
  /** No plan was active when the workout ended, so it can become a weekly plan. */
  offerRepeat: boolean
  onChange: (session: WorkoutSession) => void
  onBack: () => void
}) {
  const { t, i18n } = useTranslation()
  const { getPlan } = usePlans()
  const { getRoutine, updateRoutine, saveFailed } = useRoutines()
  const today = useToday()
  const { session } = finished
  const [assignChoice, setAssignChoice] = useState('')
  const [loadsSaved, setLoadsSaved] = useState(false)
  // Read once: the session just saved is left out, so "last time" is an earlier one.
  const [earlierSessions] = useState(() => loadSessions().filter((item) => item.id !== session.id))
  // Written down by the user, so their numbers are as good as confirmed ones.
  const [earlierResults] = useState(() => [
    ...earlierSessions,
    ...loadLoggedResults().map((result) => ({
      finishedAt: result.performedAt,
      items: loggedResultItems(result).map((item) => ({ ...item, confirmed: true })),
    })),
  ])

  // Weights that differ from what the routine prescribed, for exercises it still has.
  const newLoads = useMemo(() => {
    const changed = changedLoads(finished.workout)
    const present = new Map(
      savedRoutine?.blocks.flatMap((block) =>
        block.exercises.map((item) => [item.id, item] as const),
      ) ?? [],
    )
    const loads: Record<string, (number | null)[]> = {}
    for (const [id, weights] of Object.entries(changed)) {
      const saved = present.get(id)
      // A routine that asks for one weight takes the one the session ended with; otherwise the
      // weights go target by target, and only when the routine has as many.
      if (saved && saved.targets.length === 1) {
        loads[id] = [weights.at(-1) ?? null]
      } else if (saved && weights.length >= saved.targets.length) {
        // Rounds added during the workout come last, and the routine does not have them.
        const own = weights.slice(0, saved.targets.length)
        if (own.some((weight, round) => weight !== saved.targets[round]?.weightKg)) {
          loads[id] = own
        }
      }
    }
    return loads
  }, [finished.workout, savedRoutine])

  /** Makes this session's weights the ones the routine prescribes from now on. */
  function saveLoadsToRoutine() {
    if (!savedRoutine) {
      return
    }

    // The saved routine may have been edited since: only its weights change, found by exercise.
    updateRoutine(savedRoutine.id, {
      name: savedRoutine.name,
      description: savedRoutine.description,
      blocks: applySessionLoads(savedRoutine, newLoads).blocks,
    })
    setLoadsSaved(true)
  }

  /** The session is already saved, so changes to it update the stored record directly. */
  function updateSession(next: WorkoutSession) {
    onChange(next)
    saveSessions(loadSessions().map((item) => (item.id === next.id ? next : item)))
  }

  function updateSessionNotes(notes: string) {
    updateSession({ ...session, notes })
  }

  /** Credits the saved session to one of the current week's open plan slots. */
  function assignSessionToSlot() {
    if (!assignChoice) {
      return
    }

    const slot = assignSlots.find(
      (item) => `${item.plan.id}:${item.weekIndex}:${item.weekday}` === assignChoice,
    )
    if (!slot) {
      return
    }

    creditSession(planSlotContext(slot.plan, slot.weekIndex, slot.weekday))
  }

  /** Saves the plan slot on the stored session and switches the summary to its plan section. */
  function creditSession(context: SessionPlanContext) {
    saveSessions(
      loadSessions().map((item) => (item.id === session.id ? { ...item, plan: context } : item)),
    )
    onChange({ ...session, plan: context })
  }

  const finishedPlan = session.plan ? getPlan(session.plan.planId) : undefined
  const nextSlot = finishedPlan ? planNextSlot(finishedPlan, loadSessions(), today) : null
  const nextRoutineId = nextSlot
    ? finishedPlan?.days.find((day) => day.weekday === nextSlot.weekday)?.routineId
    : null
  const nextRoutine = nextRoutineId ? getRoutine(nextRoutineId) : undefined

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 text-center">
      <span
        className="flex size-16 items-center justify-center rounded-full bg-accent-soft text-3xl font-semibold text-accent"
        aria-hidden="true"
      >
        ✓
      </span>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        {t('workout.completeTitle')}
      </h1>

      <dl className="grid w-full max-w-sm grid-cols-2 gap-3">
        <div className="rounded-2xl border border-line bg-surface-raised p-4 text-left">
          <dt className="text-xs font-medium text-ink-muted">{t('workout.elapsed')}</dt>
          <dd className="mt-1 font-mono text-xl font-semibold tabular-nums">
            {formatDuration(session.durationSeconds)}
          </dd>
        </div>
        <div className="rounded-2xl border border-line bg-surface-raised p-4 text-left">
          <dt className="text-xs font-medium text-ink-muted">{t('workout.setsDone')}</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums">
            <SessionSets session={session} />
          </dd>
        </div>
      </dl>

      <BlockTimesList
        session={session}
        earlier={earlierSessions}
        className="flex w-full max-w-sm flex-col gap-1 text-left text-sm"
      />

      <ConfirmResults
        session={session}
        language={i18n.resolvedLanguage ?? i18n.language}
        onChange={updateSession}
      />

      {/* Under the results: correcting one changes this list, and must not move the fields. */}
      <ImprovementsList session={session} earlier={earlierResults} />

      <label className="flex w-full max-w-md flex-col gap-1 text-left">
        <span className="text-sm font-medium">{t('workout.sessionNotes')}</span>
        <textarea
          rows={3}
          value={session.notes}
          onChange={(event) => updateSessionNotes(event.target.value)}
          placeholder={t('workout.sessionNotesPlaceholder')}
          className={inputField}
        />
      </label>

      {loadsSaved && !saveFailed ? (
        <p role="status" className="text-sm font-medium">
          {t('workout.loadsSaved')}
        </p>
      ) : Object.keys(newLoads).length > 0 ? (
        <button type="button" onClick={saveLoadsToRoutine} className={secondaryButton}>
          {t('workout.saveLoads')}
        </button>
      ) : null}

      {session.plan ? (
        <div className="flex max-w-md flex-col items-center gap-3">
          <p className="text-sm font-medium">
            {t('plans.sessionTag', {
              plan: session.plan.planName,
              week: session.plan.weekIndex,
              weekday: t(`planWeek.weekdays.${session.plan.weekday}`),
            })}
          </p>
          {nextSlot && nextRoutine ? (
            <p className="text-sm text-ink-muted">
              {t('plans.nextUp')}: {t(`planWeek.weekdays.${nextSlot.weekday}`)} · {nextRoutine.name}
            </p>
          ) : null}
          <Link to={`/plans/${session.plan.planId}`} className={secondaryButton}>
            {t('plans.backToPlan')}
          </Link>
        </div>
      ) : assignSlots.length > 0 ? (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            assignSessionToSlot()
          }}
          className="flex w-full max-w-md flex-col gap-2 rounded-2xl border border-line bg-surface-raised p-4 text-left"
        >
          <label htmlFor="assign-slot" className="text-sm font-medium">
            {t('plans.assignToSlot')}
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <select
              id="assign-slot"
              value={assignChoice}
              onChange={(event) => setAssignChoice(event.target.value)}
              className={`${inputField} min-w-0 flex-1`}
            >
              <option value="">{t('plans.assignChoose')}</option>
              {assignSlots.map((slot) => {
                const routineName = getRoutine(slot.routineId)?.name ?? t('plans.missingRoutine')

                return (
                  <option
                    key={`${slot.plan.id}:${slot.weekIndex}:${slot.weekday}`}
                    value={`${slot.plan.id}:${slot.weekIndex}:${slot.weekday}`}
                  >
                    {t(`planWeek.weekdays.${slot.weekday}`)} · {routineName} · {slot.plan.name}
                  </option>
                )
              })}
            </select>
            <button
              type="submit"
              disabled={!assignChoice}
              className={`${compactPrimaryButton} disabled:cursor-not-allowed disabled:opacity-40`}
            >
              {t('common.save')}
            </button>
          </div>
        </form>
      ) : offerRepeat && savedRoutine && !savedRoutine.planOnly ? (
        <RepeatWeekly routine={savedRoutine} session={session} onCredit={creditSession} />
      ) : null}

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link to="/routines" className={primaryButton}>
          {t('workout.backToRoutines')}
        </Link>
        <button type="button" onClick={onBack} className={secondaryButton}>
          {t('workout.backToWorkout')}
        </button>
        <Link to="/history" className={secondaryButton}>
          {t('workout.viewActivity')}
        </Link>
      </div>
    </div>
  )
}
