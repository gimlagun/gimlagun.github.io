import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Disclosure } from '@/components/Disclosure'
import { ExerciseFigure } from '@/components/ExerciseFigure'
import { ConfirmResults } from '@/components/workout/ConfirmResults'
import { BlockTimesList } from '@/components/workout/BlockTimesList'
import { ImprovementsList } from '@/components/workout/ImprovementsList'
import { PlanAfterWorkout } from '@/components/workout/PlanAfterWorkout'
import { useRoutines } from '@/hooks/useRoutines'
import { totalEntries } from '@/lib/blockHelpers'
import { findExerciseAnimation } from '@/lib/exerciseAnimation'
import { formatDuration } from '@/lib/format'
import { sessionImprovements } from '@/lib/improvements'
import { loadLoggedResults, loggedResultItems } from '@/lib/loggedResults'
import { loadSessions, saveSessions, type Routine, type WorkoutSession } from '@/lib/routines'
import { applySessionLoads, changedLoads, workoutProgress } from '@/lib/workout'
import type { FinishedWorkout } from '@/lib/workoutSessionContext'
import { bottomBar, compactButton, inputField, primaryButton, textLink } from '@/lib/styles'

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

  // The exercise that went best or, with no news, the first one done. It stays while sets are corrected.
  const [figureId] = useState(() =>
    [
      ...sessionImprovements(session, earlierResults).map(({ key }) => key),
      ...session.items.map(({ catalogId }) => catalogId),
    ].find((id) => id && findExerciseAnimation(id)),
  )
  const figureName =
    session.items.find(({ catalogId }) => catalogId === figureId)?.exerciseName ?? ''
  const [notesOpen] = useState(session.notes !== '')
  const setsDone = session.items.length
  const openEnded = session.prescription.some((block) => block.format.kind === 'amrap')
  const setsText =
    allDone || openEnded ? `${setsDone}` : `${setsDone} / ${totalEntries(session.prescription)}`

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
    <div className="flex flex-col gap-6">
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start lg:gap-10">
        <div className="flex flex-col items-center gap-4 text-center">
          {figureId ? (
            <div
              className={`w-full rounded-2xl p-3 ${allDone ? 'bg-effort-soft lg:p-6' : 'bg-surface-raised'}`}
            >
              {/* It moves for a whole workout, and rests when it ended early. */}
              <ExerciseFigure
                catalogId={figureId}
                label={figureName}
                still={!allDone}
                className={`w-full ${allDone ? 'h-36 compact:h-24 sm:h-48 lg:h-72 display:h-96' : 'h-24 compact:h-20 sm:h-32 lg:h-48'}`}
              />
            </div>
          ) : null}
          <div>
            <h1 className="text-title font-semibold tracking-tight">
              {t(allDone ? 'workout.completeTitle' : 'workout.savedTitle')}
            </h1>
            <p className="text-reading text-ink-muted">{session.routineName}</p>
            {allDone ? null : <p className="mt-1 text-reading">{t('workout.savedBody')}</p>}
          </div>
          <dl className="flex gap-10">
            {(
              [
                ['elapsed', formatDuration(session.durationSeconds)],
                ['setsDone', setsText],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="text-detail text-ink-muted">{t(`workout.${label}`)}</dt>
                <dd className="text-title font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <BlockTimesList
            session={session}
            earlier={earlierSessions}
            className="flex w-full flex-col gap-1 text-detail"
          />

          <ConfirmResults
            session={session}
            language={i18n.resolvedLanguage ?? i18n.language}
            onChange={updateSession}
          />

          {/* Under the results: correcting one changes this list, and must not move the fields. */}
          <ImprovementsList session={session} earlier={earlierResults} />

          {savedRoutine ? <PlanAfterWorkout routine={savedRoutine} /> : null}

          {loadsSaved && !saveFailed ? (
            <p role="status" className="text-detail font-medium">
              {t('workout.loadsSaved')}
            </p>
          ) : Object.keys(newLoads).length > 0 ? (
            <button
              type="button"
              onClick={saveLoadsToRoutine}
              className={`${compactButton} self-start`}
            >
              {t('workout.saveLoads')}
            </button>
          ) : null}

          <Disclosure summary={t('workout.sessionNotes')} open={notesOpen}>
            <textarea
              rows={3}
              value={session.notes}
              onChange={(event) => updateSessionNotes(event.target.value)}
              aria-label={t('workout.sessionNotes')}
              placeholder={t('workout.sessionNotesPlaceholder')}
              className={`${inputField} py-2`}
            />
          </Disclosure>

          <div className="flex flex-wrap items-center gap-x-6">
            <button type="button" onClick={onBack} className={textLink}>
              {t('workout.backToWorkout')}
            </button>
            <Link to="/history" className={textLink}>
              {t('workout.viewActivity')}
            </Link>
          </div>
        </div>
      </div>

      <div data-bottom-bar className={bottomBar}>
        <Link to="/routines" className={`${primaryButton} max-sm:w-full`}>
          {t('workout.close')}
        </Link>
      </div>
    </div>
  )
}
