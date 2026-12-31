import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { SessionSets } from '@/components/SessionSets'
import { ConfirmResults } from '@/components/workout/ConfirmResults'
import { BlockTimesList } from '@/components/workout/BlockTimesList'
import { ImprovementsList } from '@/components/workout/ImprovementsList'
import { PlanAfterWorkout } from '@/components/workout/PlanAfterWorkout'
import { useRoutines } from '@/hooks/useRoutines'
import { formatDuration } from '@/lib/format'
import { loadLoggedResults, loggedResultItems } from '@/lib/loggedResults'
import { loadSessions, saveSessions, type Routine, type WorkoutSession } from '@/lib/routines'
import { applySessionLoads, changedLoads, workoutProgress } from '@/lib/workout'
import type { FinishedWorkout } from '@/lib/workoutSessionContext'
import { inputField, primaryButton, secondaryButton } from '@/lib/styles'

export function WorkoutSummary({
  finished,
  savedRoutine,
  onChange,
  onBack,
}: {
  finished: FinishedWorkout
  /** The routine as it is saved now; null when it was deleted. */
  savedRoutine: Routine | undefined
  onChange: (session: WorkoutSession) => void
  onBack: () => void
}) {
  const { t, i18n } = useTranslation()
  const { updateRoutine, saveFailed } = useRoutines()
  const { session } = finished
  const allDone = workoutProgress(finished.workout) === 100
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

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 text-center">
      <span
        className="flex size-16 items-center justify-center rounded-full bg-accent-soft text-3xl font-semibold text-accent"
        aria-hidden="true"
      >
        ✓
      </span>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        {t(allDone ? 'workout.completeTitle' : 'workout.savedTitle')}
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

      {savedRoutine ? <PlanAfterWorkout routine={savedRoutine} /> : null}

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
