import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useActiveWorkout } from '@/hooks/useActiveWorkout'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { useToday } from '@/hooks/useToday'
import { WorkoutConflict } from '@/components/workout/WorkoutConflict'
import { WorkoutRun } from '@/components/workout/WorkoutRun'
import { WorkoutSummary } from '@/components/workout/WorkoutSummary'
import { routineTotalSets } from '@/lib/blocks'
import {
  clearActiveWorkout,
  getConflictingWorkout,
  openWorkout,
  setActiveWorkout,
} from '@/lib/activeWorkout'
import { startingLoads } from '@/lib/startingLoads'
import { buildSession, countDoneSets, unrunAmraps } from '@/lib/workout'
import { blockSeconds, resume, sessionRoutine, sessionSeconds } from '@/lib/workoutClock'
import { countEvent } from '@/lib/usage'
import { appendSession, loadSessions, saveSessions } from '@/lib/routines'
import { primaryButton } from '@/lib/styles'
import {
  collectAssignableSlots,
  confirmFinish,
  loadPastPerformance,
  planContextFromParams,
  type FinishedWorkout,
} from '@/lib/workoutSessionContext'

export function WorkoutPage() {
  const { routineId } = useParams()

  return <WorkoutGate key={routineId} />
}

/** Holds the workout back while another routine's workout is still running. */
function WorkoutGate() {
  const { t, i18n } = useTranslation()
  const { routineId } = useParams()
  const { getRoutine } = useRoutines()
  const [conflict, setConflict] = useState(() =>
    routineId ? getConflictingWorkout(routineId) : null,
  )
  const [error, setError] = useState<string | null>(null)

  const next = routineId ? getRoutine(routineId) : undefined

  if (!conflict || !next) {
    return <WorkoutScreen />
  }

  // Not advanced or stored: the user may still discard it. What is due is counted all the same.
  const now = Date.now()
  const running = conflict.routine
  const loaded = sessionRoutine(conflict)
  const seconds = (blockId: string) => blockSeconds(conflict, blockId, now)
  const doneSets = countDoneSets(loaded, conflict.entries)
  const record = buildSession({
    routine: loaded,
    entries: conflict.entries,
    startedAt: conflict.startedAt ?? now,
    finishedAt: now,
    durationSeconds: sessionSeconds(conflict, now),
    plan: conflict.plan,
    language: i18n.resolvedLanguage ?? i18n.language,
    blockSeconds: seconds,
  })

  function finishRunning() {
    const missingAmraps = unrunAmraps(loaded, conflict?.entries ?? {}, seconds)
    if (!confirmFinish(t, doneSets, routineTotalSets(loaded), missingAmraps)) {
      return
    }

    if (!appendSession(record)) {
      setError(t('workout.saveError'))
      return
    }

    countEvent('workout-finished')
    clearActiveWorkout()
    setConflict(null)
  }

  return (
    <WorkoutConflict
      runningId={running.id}
      runningName={running.name}
      doneSets={doneSets}
      nextName={next.name}
      error={error}
      onFinish={record.items.length > 0 ? finishRunning : undefined}
      onDiscard={() => {
        if (window.confirm(t('workout.discardConfirm'))) {
          clearActiveWorkout()
          setConflict(null)
        }
      }}
    />
  )
}

/** The workout page: opens the workout of this routine, then shows it or its summary. */
function WorkoutScreen() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { routineId } = useParams()
  const [searchParams] = useSearchParams()
  const { getRoutine } = useRoutines()
  const { getPlan, activePlans } = usePlans()
  const today = useToday()
  const stored = useActiveWorkout()
  const saved = routineId ? getRoutine(routineId) : undefined
  const workout = stored && stored.routine.id === routineId ? stored : null
  const [finished, setFinished] = useState<FinishedWorkout | null>(null)
  // Kept when the user goes back from the summary, so the note is not lost.
  const [sessionNotes, setSessionNotes] = useState('')
  const [assignSlots] = useState(() => collectAssignableSlots(activePlans, loadSessions(), today))
  // Decided once: creating a plan from the summary must not hide its confirmation.
  const [offerRepeat] = useState(() => activePlans.length === 0)

  // Before Start the draft follows the saved routine and the plan day in the link; afterwards
  // only the copy it took counts, even if the routine is edited or deleted.
  useEffect(() => {
    if (!routineId || finished) {
      return
    }

    openWorkout(
      routineId,
      saved,
      saved ? planContextFromParams(searchParams, saved, getPlan) : null,
      saved ? startingLoads(saved, loadPastPerformance(), language) : {},
    )
  }, [routineId, saved, searchParams, getPlan, finished, language])

  function backToWorkout() {
    if (!finished) {
      return
    }

    const { session, workout: frozen, wasPaused } = finished
    saveSessions(loadSessions().filter((item) => item.id !== session.id))
    setSessionNotes(session.notes)
    const restored = { ...frozen, plan: session.plan }
    setActiveWorkout(wasPaused ? restored : resume(restored, Date.now()))
    setFinished(null)
  }

  if (finished) {
    return (
      <WorkoutSummary
        finished={finished}
        savedRoutine={saved}
        assignSlots={finished.session.plan ? [] : assignSlots}
        offerRepeat={offerRepeat}
        onChange={(session) => setFinished({ ...finished, session })}
        onBack={backToWorkout}
      />
    )
  }

  if (!workout) {
    // The draft is being opened; with no routine to open there is nothing to run.
    return saved ? null : (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-2xl font-semibold">{t('workout.notFound')}</h1>
        <Link to="/routines" className={primaryButton}>
          {t('workout.backToRoutines')}
        </Link>
      </div>
    )
  }

  return (
    <WorkoutRun
      workout={workout}
      notes={sessionNotes}
      onFinished={(next) => {
        // Shown first, so the screen never sees a workout that is gone and no summary.
        setFinished(next)
        clearActiveWorkout()
      }}
    />
  )
}
