import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useActiveWorkout } from '@/hooks/useActiveWorkout'
import { useNow } from '@/hooks/useNow'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { useToday } from '@/hooks/useToday'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { SessionSets } from '@/components/SessionSets'
import { BlockTimer, EmomTimer } from '@/components/workout/BlockTimers'
import { BlockTimesList } from '@/components/workout/BlockTimesList'
import {
  ExerciseDetails,
  ExerciseSummaryList,
  LastPerformanceHint,
} from '@/components/workout/ExerciseInfo'
import {
  NowCard,
  type EndedAmrap,
  type NowActions,
  type TimedRound,
} from '@/components/workout/NowCard'
import { RoundsList } from '@/components/workout/RoundsList'
import { RepeatWeekly } from '@/components/workout/RepeatWeekly'
import { SessionLoadsPanel } from '@/components/workout/SessionLoadsPanel'
import { SetCard } from '@/components/workout/SetCard'
import { WorkoutBar } from '@/components/workout/WorkoutBar'
import { WorkoutConflict } from '@/components/workout/WorkoutConflict'
import { formatDuration, formatTimeSpan } from '@/lib/format'
import { exerciseLoadKind, exerciseName, exerciseTakesWeight } from '@/lib/exerciseRef'
import { bestWeight } from '@/lib/progression'
import { lastPerformedSets, type PerformanceSource } from '@/lib/history'
import { loadLoggedResults, loggedResultItems } from '@/lib/loggedResults'
import { formatMetricValue } from '@/lib/metrics'
import {
  blockEntryKeys,
  blockEquipment,
  blockExercises,
  blockIsEmpty,
  blockTotalEntries,
  entryOccurrence,
  routineTotalSets,
} from '@/lib/blocks'
import {
  clearActiveWorkout,
  getActiveWorkout,
  getConflictingWorkout,
  openWorkout,
  setActiveWorkout,
} from '@/lib/activeWorkout'
import {
  plannedRoutineId,
  planNextSlot,
  planSlotContext,
  planSlotDate,
  planWeek,
  planWeekIndex,
} from '@/lib/planProgress'
import type { TrainingPlan } from '@/lib/plans'
import { startingLoads } from '@/lib/startingLoads'
import { blockRoundPhases } from '@/lib/roundPhases'
import {
  applySessionLoads,
  buildSession,
  buildSteps,
  changedLoads,
  countDoneSets,
  isStepDone,
  stepCue,
  unrunAmraps,
  workoutProgress,
  type StepProgress,
  type WorkoutStep,
} from '@/lib/workout'
import {
  activityRemaining,
  addRound,
  adjustRest,
  blockSeconds,
  canDoLater,
  cancelActivity,
  doLater,
  editSet,
  endAmrap,
  finishListBlock,
  laterMove,
  pause,
  rateSet,
  removeRound,
  resetBlock,
  restartRound,
  restoreBlock,
  resume,
  sessionRoutine,
  sessionSeconds,
  setLoad,
  skipRest,
  snapshotBlock,
  startBlock,
  startHold,
  startTimedRound,
  startWorkout,
  toggleSet,
  undoDoLater,
  undoLoggedAway,
  type BlockSnapshot,
  type LaterMove,
} from '@/lib/workoutClock'
import { FRESH_EVENT_MS } from '@/lib/workoutCues'
import { runAction } from '@/lib/workoutRun'
import { announce } from '@/lib/announcements'
import {
  appendSession,
  loadSessions,
  saveSessions,
  type ActiveWorkout,
  type Exercise,
  type Routine,
  type RoutineBlock,
  type SessionPlanContext,
  type SetEntry,
  type WorkoutSession,
} from '@/lib/routines'
import {
  compactButton,
  compactPrimaryButton,
  inputField,
  primaryButton,
  secondaryButton,
} from '@/lib/styles'
import { primeSounds, playCue } from '@/lib/sounds'
import { formatWeight } from '@/lib/units'

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`size-4 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

type AssignableSlot = {
  plan: TrainingPlan
  weekIndex: number
  weekday: number
  routineId: string
}

function planContextFromParams(
  params: URLSearchParams,
  routine: Routine,
  getPlan: (id: string) => TrainingPlan | undefined,
): SessionPlanContext | null {
  const planId = params.get('plan')
  if (!planId) {
    return null
  }

  const plan = getPlan(planId)
  const weekIndex = Number(params.get('week'))
  const weekday = Number(params.get('weekday'))

  if (
    !plan ||
    !Number.isInteger(weekIndex) ||
    weekIndex < 1 ||
    !Number.isInteger(weekday) ||
    weekday < 1 ||
    weekday > 7
  ) {
    return null
  }

  const date = planSlotDate(plan, weekIndex, weekday)
  if (plannedRoutineId(plan, date) !== routine.id || date < plan.startDate) {
    return null
  }

  return planSlotContext(plan, weekIndex, weekday)
}

/** Everything the user has done: finished workouts and results logged by hand. */
function loadPastPerformance(): PerformanceSource[] {
  return [
    ...loadSessions(),
    ...loadLoggedResults().map((result) => ({
      finishedAt: result.performedAt,
      items: loggedResultItems(result),
    })),
  ]
}

/** Current week's open slots, used to credit an untagged session to a plan. */
function collectAssignableSlots(
  plans: TrainingPlan[],
  sessions: WorkoutSession[],
  today: string,
): AssignableSlot[] {
  const slots: AssignableSlot[] = []

  for (const plan of plans) {
    const weekIndex = planWeekIndex(plan, today)
    if (weekIndex === null) {
      continue
    }

    for (const slot of planWeek(plan, sessions, today)) {
      if (slot.routineId !== null && (slot.state === 'missed' || slot.state === 'today')) {
        slots.push({ plan, weekIndex, weekday: slot.weekday, routineId: slot.routineId })
      }
    }
  }

  return slots
}

/** Taps on Done closer together than this are one tap. */
const DOUBLE_TAP_MS = 500

/** Blocks done as one list against the clock: one Start, and one tap when it is finished. */
function isListBlock(block: RoutineBlock | undefined): boolean {
  return block?.kind === 'ladder' || block?.kind === 'forTime'
}

/** Asks before ending a workout with work missing. True when it can be finished. */
function confirmFinish(
  t: TFunction,
  doneSets: number,
  totalSets: number,
  missingAmraps: number,
): boolean {
  const missing = totalSets - doneSets
  const parts: string[] = []

  if (missingAmraps > 0) {
    parts.push(t('workout.amrapNotRun'))
  }
  if (missing > 0) {
    parts.push(t('workout.finishConfirm', { count: missing, total: totalSets }))
  } else if (missingAmraps > 0) {
    parts.push(t('workout.finishAnyway'))
  }

  return parts.length === 0 || window.confirm(parts.join(' '))
}

/** A rest or a countdown into work is running. */
function isResting(workout: ActiveWorkout): boolean {
  return workout.activity?.kind === 'rest' || workout.activity?.kind === 'ready'
}

/** What the summary needs once the workout is over: the session and the workout it came from. */
type FinishedWorkout = {
  session: WorkoutSession
  /** Frozen at the moment of finishing: the time on the summary does not count. */
  workout: ActiveWorkout
  wasPaused: boolean
}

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

function WorkoutSummary({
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
  const { t } = useTranslation()
  const { getPlan } = usePlans()
  const { getRoutine, updateRoutine, saveFailed } = useRoutines()
  const today = useToday()
  const { session } = finished
  const [assignChoice, setAssignChoice] = useState('')
  const [loadsSaved, setLoadsSaved] = useState(false)
  // Read once: the session just saved is left out, so "last time" is an earlier one.
  const [earlierSessions] = useState(() => loadSessions().filter((item) => item.id !== session.id))

  // Weights that differ from what the routine prescribed, for exercises it still has.
  const newLoads = useMemo(() => {
    const changed = changedLoads(finished.workout.routine, finished.workout.entries)
    const present = new Set(
      savedRoutine?.blocks.flatMap((block) => blockExercises(block).map((item) => item.id)) ?? [],
    )
    return Object.fromEntries(Object.entries(changed).filter(([id]) => present.has(id)))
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

  /** The session is already saved, so notes update the stored record directly. */
  function updateSessionNotes(notes: string) {
    const next = { ...session, notes }
    onChange(next)
    saveSessions(loadSessions().map((item) => (item.id === next.id ? next : item)))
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

function WorkoutRun({
  workout,
  notes,
  onFinished,
}: {
  workout: ActiveWorkout
  notes: string
  onFinished: (finished: FinishedWorkout) => void
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const unit = useWeightUnit()
  const now = useNow()

  const { entries, activity, startedAt } = workout
  const routine = useMemo(
    () => sessionRoutine(workout),
    // The routine as the session runs it: loads applied, blocks in session order.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [workout.routine, workout.loads, workout.blockOrder],
  )
  const blockClock = (blockId: string) => blockSeconds(workout, blockId, now)
  const resting = isResting(workout)
  const paused = workout.pausedAt !== null
  const restRemaining = resting ? Math.ceil(activityRemaining(workout, now) ?? 0) : 0
  // What a pause froze: the time left of a rest, a countdown or a hold.
  const frozenLabel =
    activity?.kind === 'rest'
      ? t('workout.rest')
      : activity?.kind === 'ready'
        ? t('workout.getReady')
        : activity?.kind === 'hold'
          ? t('workout.remaining')
          : null
  const pausedLeft =
    paused && frozenLabel
      ? { label: frozenLabel, seconds: Math.ceil(activityRemaining(workout, now) ?? 0) }
      : null

  // What a block finished in one tap looked like before, so a slip can be taken back.
  const [blockUndo, setBlockUndo] = useState<BlockSnapshot | null>(null)
  // A block just moved to the end, until the next logged set or Start: it can be taken back.
  const [moved, setMoved] = useState<LaterMove | null>(null)
  const [finishError, setFinishError] = useState<string | null>(null)
  // Last set ticked off, so the rest bar can ask for its effort while it rests.
  const [lastDone, setLastDone] = useState<{ key: string; index: number } | null>(null)
  const [pastSessions] = useState(() => loadSessions())
  const [pastPerformance] = useState(loadPastPerformance)
  const [showRoutine, setShowRoutine] = useState(false)
  // null follows the default (shown before the workout starts); ?adjust also shows it later.
  const [loadsOpen, setLoadsOpen] = useState<boolean | null>(
    searchParams.get('adjust') === '1' ? true : null,
  )
  // What screen readers hear about the rest; the ticking number stays silent.
  const [restNews, setRestNews] = useState<{ seconds: number } | 'over' | 'paused' | null>(null)
  const [barHeight, setBarHeight] = useState(0)
  const updateBarHeight = useCallback((height: number) => setBarHeight(height), [])
  const actionRef = useRef<HTMLButtonElement>(null)
  const headingRef = useRef<HTMLParagraphElement>(null)
  const pauseRef = useRef<HTMLButtonElement>(null)
  const focusWasInRestRef = useRef(false)
  const lastDoneTapRef = useRef(0)

  const totalSets = useMemo(() => routineTotalSets(routine), [routine])
  const doneSets = useMemo(() => countDoneSets(routine, entries), [routine, entries])
  const steps = useMemo(() => buildSteps(routine, t, language), [routine, t, language])
  const loadExercises = useMemo(() => {
    const unique = new Map<string, Exercise>()
    for (const block of routine.blocks) {
      for (const exercise of blockExercises(block)) {
        const takesWeight = exerciseTakesWeight(exercise.ref, exercise.target.weightKg)
        if (takesWeight && !unique.has(exercise.id)) {
          unique.set(exercise.id, exercise)
        }
      }
    }

    return [...unique.values()]
  }, [routine])
  // Loads are set up before starting; once the workout runs, single sets are adjusted instead.
  const showLoads = loadsOpen ?? startedAt === null
  const lastLoads = useMemo(() => {
    const result: Record<string, number> = {}
    for (const exercise of loadExercises) {
      const weights = (lastPerformedSets(pastPerformance, exercise, language)?.sets ?? []).flatMap(
        (set) => (set.actual.weightKg === null ? [] : [set.actual.weightKg]),
      )
      const best = bestWeight(weights, exerciseLoadKind(exercise.ref) === 'assistance')
      if (best !== null) {
        result[exercise.id] = best
      }
    }
    return result
  }, [loadExercises, pastPerformance, language])
  const currentStep = steps.find((step) => !isStepDone(step, entries, blockClock))
  const currentStepId = currentStep ? `${currentStep.key}:${currentStep.index}` : null
  const progressRef = useRef<StepProgress | null>(null)
  const routineListRef = useRef<HTMLOListElement>(null)

  // Announce the beginning of the next step, whether it follows immediately or after rest.
  useEffect(() => {
    const next: StepProgress = {
      stepId: currentStep ? `${currentStep.key}:${currentStep.index}` : null,
      doneSets,
      resting,
    }

    const previous = progressRef.current
    progressRef.current = next

    // The end of a rest is the clock's to announce, and what the clock did while nobody
    // looked is not worth a beep.
    const cue = stepCue(previous, next)
    const latest = Math.max(
      0,
      ...Object.values(entries).flatMap((list) => list.map((entry) => entry.completedAt ?? 0)),
    )
    const fresh = Date.now() - latest <= FRESH_EVENT_MS
    const restEnded = previous?.resting === true && !next.resting
    if (cue && fresh && !restEnded && document.visibilityState === 'visible') {
      playCue(cue)
    }
  }, [currentStep, doneSets, resting, entries])

  useEffect(() => {
    if (!currentStepId) {
      return
    }

    // Keep the current step in view in the routine list as the workout advances.
    // Only the list scrolls: scrollIntoView would also move the page.
    const list = routineListRef.current
    const step = list?.querySelector(`[data-step="${currentStepId}"]`)
    if (!list || !step) {
      return
    }

    const stepRect = step.getBoundingClientRect()
    const offset = stepRect.top - list.getBoundingClientRect().top
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    list.scrollTo({
      top: list.scrollTop + offset - (list.clientHeight - stepRect.height) / 2,
      behavior: reducedMotion ? 'auto' : 'smooth',
    })
  }, [currentStepId, showRoutine])

  // Focus that was inside the rest controls must not vanish with them.
  useEffect(() => {
    const remember = (event: FocusEvent) => {
      focusWasInRestRef.current =
        event.target instanceof Element && event.target.closest('[data-rest-controls]') !== null
    }

    document.addEventListener('focusin', remember)
    return () => document.removeEventListener('focusin', remember)
  }, [])

  useEffect(() => {
    if (!resting && focusWasInRestRef.current) {
      focusWasInRestRef.current = false
      if (document.activeElement === document.body || document.activeElement === null) {
        ;(actionRef.current ?? headingRef.current)?.focus()
      }
    }
  }, [resting])

  // The rest is announced when it starts and when it ends, never as a number ticking.
  const restKey = resting && activity ? `${activity.kind}:${activity.startedAt}` : null
  const previousRestKeyRef = useRef(restKey)
  const restCancelledRef = useRef(false)
  useEffect(() => {
    const previous = previousRestKeyRef.current
    previousRestKeyRef.current = restKey

    if (
      restKey !== null &&
      restKey !== previous &&
      (activity?.kind === 'rest' || activity?.kind === 'ready')
    ) {
      setRestNews({ seconds: activity.seconds })
    } else if (restKey === null && previous !== null) {
      setRestNews(restCancelledRef.current ? null : 'over')
      restCancelledRef.current = false
    }
  }, [restKey, activity])

  const restMessage = moved
    ? t('workout.laterMoved')
    : restNews === null
      ? null
      : restNews === 'paused'
        ? t('workout.paused')
        : restNews === 'over'
          ? currentStep
            ? t('workout.restOver', { next: currentStep.label })
            : t('workout.restOverDone')
          : t('workout.restStarted', { time: formatTimeSpan(restNews.seconds) })
  useEffect(() => {
    announce(restMessage)
  }, [restMessage, moved])

  // The new current exercise is where the user looks next, so the focus goes to its heading.
  useEffect(() => {
    if (moved) {
      headingRef.current?.focus()
    }
  }, [moved])
  useEffect(() => () => announce(null), [])

  // Pause and Resume trade places in the bar: the focus follows, so it never lands on the page.
  const wasPausedRef = useRef(paused)
  const focusFollowsRef = useRef(false)
  useEffect(() => {
    if (wasPausedRef.current !== paused && focusFollowsRef.current) {
      ;(paused ? actionRef : pauseRef).current?.focus()
    }
    focusFollowsRef.current = false
    wasPausedRef.current = paused
  }, [paused])

  const emptyRoutine = routine.blocks.length === 0 || routine.blocks.every(blockIsEmpty)

  /** Lets the workout go a step further as the user asks for it. */
  function act(change: (current: ActiveWorkout, at: number) => ActiveWorkout) {
    return runAction(change)
  }

  /** A tap that follows the last one too closely is the same tap. */
  function freshTap(): boolean {
    const tappedAt = Date.now()
    if (tappedAt - lastDoneTapRef.current < DOUBLE_TAP_MS) {
      return false
    }

    lastDoneTapRef.current = tappedAt
    return true
  }

  /** An interruption that is not training: both clocks stop until Resume. */
  function pauseWorkout() {
    focusFollowsRef.current = document.activeElement === pauseRef.current
    act((current, at) => pause(current, at))
    setRestNews('paused')
  }

  function resumeWorkout() {
    // A double tap must not do what the button turns into.
    lastDoneTapRef.current = Date.now()
    primeSounds()
    focusFollowsRef.current = document.activeElement === actionRef.current
    act((current, at) => resume(current, at))
    setRestNews(null)
  }

  /** Takes back what the clock logged while nobody looked; the block waits for Start. */
  function undoAway() {
    ;(actionRef.current ?? headingRef.current)?.focus()
    setLastDone(null)
    act((current) => undoLoggedAway(current))
  }

  function startClock() {
    setMoved(null)
    act((current, at) => startWorkout(current, at))
  }

  function toggleEntry(key: string, index: number) {
    const before = getActiveWorkout()
    const after = act((current, at) => toggleSet(current, at, key, index))
    const done = after?.entries[key]?.[index]?.done === true

    setBlockUndo(null)
    if (done) {
      setFinishError(null)
      setMoved(null)
      setLastDone({ key, index })
    } else {
      // The rest belonged to the set that was taken back: nothing to announce as over.
      if (before && isResting(before) && after && !isResting(after)) {
        restCancelledRef.current = true
      }
      if (lastDone?.key === key && lastDone.index === index) {
        setLastDone(null)
      }
    }
  }

  function updateEntry(
    key: string,
    index: number,
    patch: Partial<Pick<SetEntry, 'value' | 'weightKg'>>,
  ) {
    act((current) => editSet(current, key, index, patch))
  }

  /** Applies one load to an exercise for the session: target plus every set not done yet. */
  function updateLoad(exerciseId: string, weightKg: number | null) {
    act((current) => setLoad(current, exerciseId, weightKg))
  }

  function endRest(change: (current: ActiveWorkout, at: number) => ActiveWorkout) {
    focusWasInRestRef.current = Boolean(document.activeElement?.closest('[data-rest-controls]'))
    act(change)
  }

  function startTimedRoundNow() {
    primeSounds()
    setMoved(null)
    setBlockUndo(null)
    act((current, at) => startTimedRound(current, at))
  }

  /** Logs everything left in a ladder or for-time block, as prescribed. */
  function finishList(block: RoutineBlock) {
    if (!freshTap()) {
      return
    }

    primeSounds()
    setMoved(null)
    setLastDone(null)
    setFinishError(null)

    let snapshot: BlockSnapshot | null = null
    act((current, at) => {
      snapshot = snapshotBlock(current, at, block.id)
      return finishListBlock(current, at, block.id)
    })
    setBlockUndo(snapshot)
  }

  function undoListBlock() {
    if (!blockUndo) {
      return
    }

    const snapshot = blockUndo
    act((current, at) => restoreBlock(current, at, snapshot))
    setBlockUndo(null)
  }

  function completeStep(step: WorkoutStep) {
    if (!freshTap()) {
      return
    }

    primeSounds()
    toggleEntry(step.key, step.index)
  }

  function startBlockClock(blockId: string) {
    primeSounds()
    lastDoneTapRef.current = Date.now()
    setBlockUndo(null)
    setMoved(null)
    act((current, at) => startBlock(current, at, blockId))
  }

  function startSetHold(key: string, index: number) {
    primeSounds()
    setMoved(null)
    act((current, at) => startHold(current, at, key, index))
  }

  /** Leaves the current block for the end of the session; whatever led into it is cancelled. */
  function doLaterNow() {
    const wasResting = isResting(workout)
    let move: LaterMove | null = null
    act((current, at) => {
      move = laterMove(current, at)
      return doLater(current, at)
    })

    if (move) {
      // The cancelled rest is not news: the move is what screen readers hear.
      restCancelledRef.current = wasResting
      setLastDone(null)
      setMoved(move)
    }
  }

  function undoLater() {
    const move = moved
    if (!move) {
      return
    }

    setMoved(null)
    act((current) => undoDoLater(current, move))
    headingRef.current?.focus()
  }

  function cancelHold() {
    act((current, at) =>
      current.activity?.kind === 'hold' ? cancelActivity(current, at) : current,
    )
  }

  const nowActions: NowActions = {
    startHold: (step) => startSetHold(step.key, step.index),
    cancelHold,
    startBlock: startBlockClock,
    resetBlock: (blockId) => act((current) => resetBlock(current, blockId)),
    startRound: () => startTimedRoundNow(),
    restartRound: (round) => {
      primeSounds()
      setMoved(null)
      act((current, at) => restartRound(current, at, round.blockId, round.roundIndex))
    },
    addRound: (blockId) => {
      setMoved(null)
      act((current, at) => addRound(current, at, blockId))
    },
    undoRound: (blockId) => act((current) => removeRound(current, blockId)),
    endAmrap: (blockId) => act((current) => endAmrap(current, blockId)),
  }

  /** The running hold of a set, when it is the one on the clock. */
  function holdOf(key: string, index: number): { remaining: number } | null {
    return activity?.kind === 'hold' && activity.key === key && activity.index === index
      ? { remaining: Math.ceil(activityRemaining(workout, now) ?? 0) }
      : null
  }

  function finishWorkout() {
    const current = act((value) => value)
    if (!current) {
      return
    }

    const finishedAt = Date.now()
    const loaded = sessionRoutine(current)
    const record = {
      ...buildSession({
        routine: loaded,
        entries: current.entries,
        startedAt: current.startedAt ?? finishedAt,
        finishedAt,
        durationSeconds: sessionSeconds(current, finishedAt),
        plan: current.plan,
        language,
        blockSeconds: (id) => blockSeconds(current, id, finishedAt),
      }),
      notes,
    }

    if (record.items.length === 0) {
      setFinishError(t('workout.finishEmpty'))
      return
    }

    const missingAmraps = unrunAmraps(loaded, current.entries, (id) =>
      blockSeconds(current, id, finishedAt),
    )
    if (
      !confirmFinish(
        t,
        countDoneSets(loaded, current.entries),
        routineTotalSets(loaded),
        missingAmraps,
      )
    ) {
      return
    }

    if (!appendSession(record)) {
      setFinishError(t('workout.saveError'))
      return
    }

    setFinishError(null)
    // The summary counts as a pause, so going back does not credit the time spent there.
    onFinished({
      session: record,
      workout: pause(current, finishedAt),
      wasPaused: current.pausedAt !== null,
    })
  }

  if (emptyRoutine) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-2xl font-semibold">{t('workout.emptyTitle')}</h1>
        <Link to={`/routines/${routine.id}/edit`} className={primaryButton}>
          {t('workout.editRoutine')}
        </Link>
      </div>
    )
  }

  const elapsedSeconds = sessionSeconds(workout, now)
  const progress = workoutProgress(routine, blockClock, doneSets, totalSets)
  const allDone = doneSets >= totalSets && unrunAmraps(routine, entries, blockClock) === 0

  const exercises = routine.blocks.flatMap((block) => blockExercises(block))
  const currentBlock = currentStep
    ? routine.blocks.find(
        (block) =>
          block.id === currentStep.key ||
          blockExercises(block).some((exercise) => exercise.id === currentStep.key),
      )
    : undefined
  const showBlockCount = routine.blocks.length > 1
  const timedRound = ((): TimedRound | null => {
    if (!currentStep) {
      return null
    }

    for (const block of routine.blocks) {
      const stepExercise = blockExercises(block).find((exercise) => exercise.id === currentStep.key)

      if (
        block.kind === 'circuit' &&
        block.roundDurationSeconds !== null &&
        stepExercise !== undefined
      ) {
        return {
          blockId: block.id,
          exercises: block.exercises,
          roundIndex: entryOccurrence(stepExercise, currentStep.index),
          totalRounds: block.rounds,
          durationSeconds: block.roundDurationSeconds,
          restAfterSeconds: block.restBetweenRoundsSeconds,
          unitKey: 'workout.round',
          phases: blockRoundPhases(block),
        }
      }

      if (
        block.kind === 'sets' &&
        block.setDurationSeconds !== null &&
        block.exercise.id === currentStep.key
      ) {
        return {
          blockId: block.id,
          exercises: [block.exercise],
          roundIndex: entryOccurrence(block.exercise, currentStep.index),
          totalRounds: block.sets,
          durationSeconds: block.setDurationSeconds,
          restAfterSeconds: block.restSeconds,
          unitKey: 'workout.set',
          phases: blockRoundPhases(block),
        }
      }

      if (
        block.kind === 'interval' &&
        block.work.metric === 'time' &&
        block.id === currentStep.key
      ) {
        return {
          blockId: block.id,
          name: block.name,
          exercises: [],
          roundIndex: currentStep.index,
          totalRounds: block.rounds,
          durationSeconds: block.work.value,
          restAfterSeconds: block.restSeconds,
          unitKey: 'workout.round',
          phases: null,
        }
      }
    }

    return null
  })()
  // What comes after the work on screen: a timed round or a list block covers many steps.
  const nextStep = currentStep
    ? steps.slice(steps.indexOf(currentStep) + 1).find((step) => {
        if (isStepDone(step, entries, blockClock)) {
          return false
        }
        if (currentBlock && isListBlock(currentBlock)) {
          return !blockEntryKeys(currentBlock).includes(step.key)
        }

        const inRound = timedRound?.exercises.find((exercise) => exercise.id === step.key)
        return !inRound || entryOccurrence(inRound, step.index) !== timedRound?.roundIndex
      })
    : undefined
  const currentExercise = exercises.find((exercise) => exercise.id === currentStep?.key)
  const loggedStep = steps.find(
    (step) => step.key === lastDone?.key && step.index === lastDone.index,
  )
  const loggedEntry = lastDone ? entries[lastDone.key]?.[lastDone.index] : undefined
  const loggedExercise = exercises.find((exercise) => exercise.id === lastDone?.key)
  const logged =
    lastDone && loggedStep && loggedEntry?.done
      ? {
          id: `${lastDone.key}:${lastDone.index}`,
          entry: loggedEntry,
          metric: loggedStep.metric,
          loadKind: loggedExercise ? exerciseLoadKind(loggedExercise.ref) : ('external' as const),
          showWeight:
            loggedExercise !== undefined &&
            exerciseTakesWeight(loggedExercise.ref, loggedEntry.weightKg),
        }
      : null
  // While the loads are being set up the current set is out of sight below them, so the
  // main button starts the workout instead of logging a set nobody has looked at.
  const settingUp = startedAt === null && showLoads && loadExercises.length > 0

  function startFromBar() {
    primeSounds()
    // A double tap must not log the first set as well.
    lastDoneTapRef.current = Date.now()
    startClock()
  }

  const ownRound =
    timedRound !== null &&
    activity?.kind === 'round' &&
    activity.blockId === timedRound.blockId &&
    activity.roundIndex === timedRound.roundIndex
  const blockClockIdle =
    currentBlock !== undefined &&
    !(activity?.kind === 'block' && activity.blockId === currentBlock.id) &&
    !((workout.blockElapsed[currentBlock.id] ?? 0) > 0)
  const roundIdle = timedRound !== null && !resting && !ownRound
  // The block does nothing until the user starts it, so there is time to set it up.
  const waiting =
    timedRound !== null
      ? roundIdle
      : !resting &&
        blockClockIdle &&
        (currentBlock?.kind === 'emom' ||
          currentBlock?.kind === 'amrap' ||
          isListBlock(currentBlock))
  const blockBegun = currentBlock
    ? blockEntryKeys(currentBlock).some((key) => entries[key]?.some((entry) => entry.done))
    : false
  const equipment =
    currentBlock && waiting && !blockBegun
      ? blockEquipment(currentBlock).map((id) => t(`catalog.equipment.${id}`))
      : []

  const previousBlock = currentBlock
    ? routine.blocks[routine.blocks.indexOf(currentBlock) - 1]
    : routine.blocks.at(-1)
  const endedAmrap: EndedAmrap | null =
    previousBlock?.kind === 'amrap' &&
    !blockBegun &&
    blockClock(previousBlock.id) >= previousBlock.durationSeconds
      ? { blockId: previousBlock.id, rounds: entries[previousBlock.id]?.length ?? 0 }
      : null

  const action = ((): { label: string; onClick: () => void } | null => {
    if (paused) {
      return { label: t('workout.resumeWorkout'), onClick: resumeWorkout }
    }
    if (settingUp) {
      return { label: t('workout.startWorkout'), onClick: startFromBar }
    }
    if (!currentStep || !currentBlock) {
      return null
    }
    if (currentBlock.kind === 'amrap') {
      return {
        label: t('workout.completeRound'),
        onClick: () => nowActions.addRound(currentBlock.id),
      }
    }
    if (timedRound && roundIdle) {
      return { label: t('workout.startTimer'), onClick: startTimedRoundNow }
    }
    if (waiting) {
      return { label: t('workout.startTimer'), onClick: () => startBlockClock(currentBlock.id) }
    }
    if (isListBlock(currentBlock)) {
      return { label: t('workout.finishBlock'), onClick: () => finishList(currentBlock) }
    }
    // A timed interval ends on its own; Done only cuts it short.
    if (currentStep.autoComplete || (timedRound && (currentBlock.kind !== 'interval' || resting))) {
      return null
    }
    return { label: t('workout.markDone'), onClick: () => completeStep(currentStep) }
  })()

  return (
    <div
      className="flex flex-col gap-8 pb-56 not-tall:gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-10"
      style={barHeight ? { paddingBottom: barHeight + 16 } : undefined}
    >
      <header className="flex flex-col gap-4 not-tall:gap-2 lg:col-span-2 lg:row-start-1">
        <Link
          to="/routines"
          className="-my-2 inline-flex min-h-11 items-center gap-1 self-start rounded-lg text-sm font-medium text-accent underline-offset-4 hover:underline"
        >
          <span aria-hidden="true">←</span>
          {t('workout.backToRoutines')}
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{routine.name}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {startedAt === null && !settingUp ? (
              <button type="button" onClick={startClock} className={compactPrimaryButton}>
                {t('workout.startWorkout')}
              </button>
            ) : null}
            <div className="text-right">
              <p className="text-xs font-medium text-ink-muted">{t('workout.elapsed')}</p>
              <p className="font-mono text-2xl font-semibold tabular-nums">
                {formatDuration(elapsedSeconds)}
              </p>
            </div>
          </div>
        </div>

        {workout.loggedAway ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-accent/40 bg-accent-soft px-4 py-2">
            <p className="text-sm font-medium">
              {t('workout.loggedAway', { n: workout.loggedAway.sets.length })}
            </p>
            <button
              type="button"
              onClick={undoAway}
              aria-label={`${t('workout.loggedAway', { n: workout.loggedAway.sets.length })} · ${t('workout.undoSet')}`}
              className={compactButton}
            >
              {t('workout.undoSet')}
            </button>
          </div>
        ) : null}

        {totalSets > 0 ? (
          <div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">
                {t('workout.progress', { done: doneSets, total: totalSets })}
              </span>
              <span className="text-ink-muted tabular-nums">{progress}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : null}
      </header>

      <div className="contents lg:col-start-1 lg:row-start-2 lg:flex lg:flex-col lg:gap-6">
        {loadExercises.length > 0 && (startedAt === null || showLoads) ? (
          <SessionLoadsPanel
            exercises={loadExercises}
            lastLoads={lastLoads}
            open={showLoads}
            onToggle={() => setLoadsOpen(!showLoads)}
            onChange={updateLoad}
          />
        ) : null}

        <NowCard
          headingRef={headingRef}
          workout={workout}
          paused={paused}
          currentStep={currentStep}
          currentBlock={currentBlock}
          currentExercise={currentExercise}
          pastPerformance={pastPerformance}
          pastSessions={pastSessions}
          timedRound={timedRound}
          equipment={equipment}
          endedAmrap={endedAmrap}
          onDoLater={canDoLater(workout, now) ? doLaterNow : null}
          moved={moved !== null}
          onUndoMoved={undoLater}
          onChange={(step, patch) => updateEntry(step.key, step.index, patch)}
          actions={nowActions}
        />

        <div className="order-3 flex flex-wrap items-center gap-3">
          {finishError ? (
            <p role="alert" className="w-full text-sm font-medium text-danger">
              {finishError}
            </p>
          ) : null}
          <button
            type="button"
            onClick={finishWorkout}
            className={allDone ? primaryButton : secondaryButton}
          >
            {t('workout.finish')}
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm(t('workout.discardConfirm'))) {
                clearActiveWorkout()
                navigate('/routines')
              }
            }}
            className={secondaryButton}
          >
            {t('workout.discard')}
          </button>
        </div>
      </div>

      <div className="order-2 flex flex-col gap-3 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-2">
        <h2 className="border-b border-line pb-2 text-lg font-semibold tracking-tight">
          <button
            type="button"
            onClick={() => setShowRoutine((value) => !value)}
            aria-expanded={showRoutine}
            aria-controls="routine-blocks"
            className="flex min-h-11 w-full items-center justify-between gap-3 text-left transition-colors hover:text-accent lg:hidden"
          >
            {showRoutine ? t('workout.hideRoutine') : t('workout.showRoutine')}
            <ChevronIcon open={showRoutine} />
          </button>
          <span className="hidden lg:block">{t('workout.fullRoutine')}</span>
        </h2>

        <ol
          ref={routineListRef}
          id="routine-blocks"
          className={`flex-col gap-4 ${showRoutine ? 'flex' : 'hidden'} lg:flex lg:max-h-[calc(100dvh-20rem)] lg:overflow-y-auto lg:overscroll-contain lg:pr-1`}
        >
          {routine.blocks.map((block) => {
            const blockTotal = blockTotalEntries(block)
            const blockDone = blockEntryKeys(block).reduce(
              (sum, key) => sum + (entries[key]?.filter((entry) => entry.done).length ?? 0),
              0,
            )

            if (block.kind === 'sets') {
              return (
                <li key={block.id}>
                  <section
                    aria-labelledby={`block-${block.id}`}
                    className="rounded-2xl border border-line bg-surface-raised p-4 sm:p-5"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <h2 id={`block-${block.id}`} className="text-lg font-semibold">
                        {exerciseName(block.exercise.ref, language)}
                      </h2>
                      <span className="text-sm text-ink-muted tabular-nums">
                        {blockDone} / {blockTotal}
                      </span>
                    </div>

                    <ExerciseDetails exercise={block.exercise} />
                    <LastPerformanceHint
                      performance={lastPerformedSets(pastPerformance, block.exercise, language)}
                    />

                    {block.warmup.length > 0 ? (
                      <p className="mt-2 text-sm text-ink-muted">
                        <span className="font-medium">{t('workout.warmup')}:</span>{' '}
                        {block.warmup.map((set, index) => (
                          <span key={index}>
                            {index > 0 ? ' · ' : ''}
                            {formatMetricValue(block.exercise.target.metric, set.value)}
                            {set.weightKg !== null
                              ? ` × ${formatWeight(set.weightKg, unit)} ${unit}`
                              : ''}
                          </span>
                        ))}
                      </p>
                    ) : null}

                    <ul className="mt-3 flex flex-col gap-2">
                      {(entries[block.exercise.id] ?? []).map((entry, index) => {
                        const setNumber = entryOccurrence(block.exercise, index) + 1
                        const title = `${t('workout.set')} ${setNumber}${
                          entry.side ? ` · ${t(`workout.sides.${entry.side}`)}` : ''
                        }`

                        return (
                          <li key={index} data-step={`${block.exercise.id}:${index}`}>
                            <SetCard
                              title={title}
                              name={exerciseName(block.exercise.ref, language)}
                              metric={block.exercise.target.metric}
                              entry={entry}
                              contextLabel={title}
                              loadKind={exerciseLoadKind(block.exercise.ref)}
                              showWeight={exerciseTakesWeight(block.exercise.ref, entry.weightKg)}
                              hold={holdOf(block.exercise.id, index)}
                              onStartHold={() => startSetHold(block.exercise.id, index)}
                              onResetHold={cancelHold}
                              onToggle={() => toggleEntry(block.exercise.id, index)}
                              onChange={(patch) => updateEntry(block.exercise.id, index, patch)}
                            />
                          </li>
                        )
                      })}
                    </ul>
                  </section>
                </li>
              )
            }

            if (block.kind === 'interval') {
              return (
                <li key={block.id}>
                  <section
                    aria-labelledby={`block-${block.id}`}
                    className="rounded-2xl border border-line bg-surface-raised p-4 sm:p-5"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <h2 id={`block-${block.id}`} className="text-lg font-semibold">
                        {block.name}
                      </h2>
                      <span className="text-sm text-ink-muted tabular-nums">
                        {blockDone} / {blockTotal}
                      </span>
                    </div>

                    {currentBlock?.id === block.id || block.work.metric === 'time' ? null : (
                      <BlockTimer
                        workout={workout}
                        blockId={block.id}
                        countUp
                        onStart={() => startBlockClock(block.id)}
                        onReset={() => nowActions.resetBlock(block.id)}
                      />
                    )}

                    <ul className="mt-3 flex flex-col gap-2">
                      {(entries[block.id] ?? []).map((entry, roundIndex) => (
                        <li key={roundIndex} data-step={`${block.id}:${roundIndex}`}>
                          <SetCard
                            title={`${t('workout.round')} ${roundIndex + 1}`}
                            name={block.name}
                            metric={block.work.metric}
                            entry={entry}
                            contextLabel={`${t('workout.round')} ${roundIndex + 1}`}
                            showWeight={false}
                            hold={holdOf(block.id, roundIndex)}
                            onStartHold={() => startSetHold(block.id, roundIndex)}
                            onResetHold={cancelHold}
                            onToggle={() => toggleEntry(block.id, roundIndex)}
                            onChange={(patch) => updateEntry(block.id, roundIndex, patch)}
                          />
                        </li>
                      ))}
                    </ul>
                  </section>
                </li>
              )
            }

            if (block.kind === 'amrap') {
              const rounds = entries[block.id] ?? []
              const timeUp = blockClock(block.id) >= block.durationSeconds

              const current = currentBlock?.id === block.id

              return (
                <li key={block.id} data-step={`${block.id}:0`}>
                  <section
                    aria-labelledby={`block-${block.id}`}
                    className="rounded-2xl border border-line bg-surface-raised p-4 sm:p-5"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <h2 id={`block-${block.id}`} className="text-lg font-semibold">
                        {t('workout.amrap')}
                      </h2>
                      <span
                        className={`text-sm tabular-nums ${timeUp ? 'font-semibold text-accent' : 'text-ink-muted'}`}
                      >
                        {timeUp ? t('workout.timeUp') : null}{' '}
                        {current ? null : `${t('workout.roundsDone')}: ${rounds.length}`}
                      </span>
                    </div>

                    {current ? null : (
                      <BlockTimer
                        workout={workout}
                        blockId={block.id}
                        seconds={block.durationSeconds}
                        onStart={() => startBlockClock(block.id)}
                        onReset={() => nowActions.resetBlock(block.id)}
                      />
                    )}

                    <ExerciseSummaryList
                      exercises={block.exercises}
                      pastPerformance={pastPerformance}
                    />

                    {current ? null : (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => nowActions.addRound(block.id)}
                          className={primaryButton}
                        >
                          {t('workout.completeRound')}
                        </button>
                        {rounds.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => nowActions.undoRound(block.id)}
                            className={secondaryButton}
                          >
                            {t('workout.undoRound')}
                          </button>
                        ) : null}
                      </div>
                    )}
                  </section>
                </li>
              )
            }

            if (block.kind === 'emom') {
              const rounds = entries[block.id] ?? []
              const roundsDone = rounds.filter((entry) => entry.done).length

              return (
                <li key={block.id}>
                  <section
                    aria-labelledby={`block-${block.id}`}
                    className="rounded-2xl border border-line bg-surface-raised p-4 sm:p-5"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <h2 id={`block-${block.id}`} className="text-lg font-semibold">
                        {t('workout.emom')}
                      </h2>
                      <span className="text-sm text-ink-muted tabular-nums">
                        {roundsDone} / {block.rounds}
                      </span>
                    </div>

                    <p className="mt-1 text-sm text-ink-muted">
                      {formatDuration(block.everySeconds)} × {block.rounds}
                    </p>

                    {currentBlock?.id === block.id ? null : (
                      <EmomTimer
                        workout={workout}
                        blockId={block.id}
                        everySeconds={block.everySeconds}
                        rounds={block.rounds}
                        onStart={() => startBlockClock(block.id)}
                        onReset={() => nowActions.resetBlock(block.id)}
                      />
                    )}

                    <ExerciseSummaryList
                      exercises={block.exercises}
                      pastPerformance={pastPerformance}
                    />

                    <ul className="mt-3 flex flex-col gap-1">
                      {rounds.map((entry, roundIndex) => (
                        <li
                          key={roundIndex}
                          data-step={`${block.id}:${roundIndex}`}
                          className={`flex min-h-10 items-center justify-between gap-3 rounded-lg border px-3 py-1.5 text-sm ${
                            entry.done ? 'border-accent bg-accent-soft' : 'border-line bg-surface'
                          }`}
                        >
                          <span className="font-medium">
                            {t('workout.round')} {roundIndex + 1}
                          </span>
                          {entry.done ? (
                            <span aria-hidden="true" className="text-accent">
                              ✓
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </section>
                </li>
              )
            }

            if (block.kind === 'ladder') {
              return (
                <li key={block.id}>
                  <section
                    aria-labelledby={`block-${block.id}`}
                    className="rounded-2xl border border-line bg-surface-raised p-4 sm:p-5"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <h2 id={`block-${block.id}`} className="text-lg font-semibold">
                        {t('workout.ladder')}
                      </h2>
                      <span className="text-sm text-ink-muted tabular-nums">
                        {blockDone} / {blockTotal}
                      </span>
                    </div>

                    {currentBlock?.id === block.id ? null : (
                      <>
                        <p className="mt-1 text-sm text-ink-muted">{block.scheme.join(' · ')}</p>
                        <ExerciseSummaryList
                          exercises={block.exercises}
                          pastPerformance={pastPerformance}
                          hideValue
                        />
                      </>
                    )}

                    <RoundsList
                      rounds={block.scheme.length}
                      exercises={block.exercises}
                      entries={entries}
                      holdOf={holdOf}
                      onStartHold={startSetHold}
                      onResetHold={cancelHold}
                      onToggle={(exercise, roundIndex) => toggleEntry(exercise.id, roundIndex)}
                      onUpdate={updateEntry}
                    />
                  </section>
                </li>
              )
            }

            if (block.kind === 'forTime') {
              return (
                <li key={block.id}>
                  <section
                    aria-labelledby={`block-${block.id}`}
                    className="rounded-2xl border border-line bg-surface-raised p-4 sm:p-5"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <h2 id={`block-${block.id}`} className="text-lg font-semibold">
                        {t('workout.forTime')}
                      </h2>
                      <span className="text-sm text-ink-muted tabular-nums">
                        {blockDone} / {blockTotal}
                      </span>
                    </div>

                    {currentBlock?.id === block.id ? null : (
                      <>
                        {block.timeCapSeconds ? (
                          <p className="mt-1 text-sm text-ink-muted">
                            {t('workout.timeCap')}: {formatDuration(block.timeCapSeconds)}
                          </p>
                        ) : null}
                        <BlockTimer
                          workout={workout}
                          blockId={block.id}
                          countUp
                          onStart={() => startBlockClock(block.id)}
                          onReset={() => nowActions.resetBlock(block.id)}
                        />
                        <ExerciseSummaryList
                          exercises={block.exercises}
                          pastPerformance={pastPerformance}
                        />
                      </>
                    )}

                    <RoundsList
                      rounds={block.rounds}
                      exercises={block.exercises}
                      entries={entries}
                      holdOf={holdOf}
                      onStartHold={startSetHold}
                      onResetHold={cancelHold}
                      onToggle={(exercise, roundIndex) => toggleEntry(exercise.id, roundIndex)}
                      onUpdate={updateEntry}
                    />
                  </section>
                </li>
              )
            }

            return (
              <li key={block.id}>
                <section
                  aria-labelledby={`block-${block.id}`}
                  className="rounded-2xl border border-line bg-surface-raised p-4 sm:p-5"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 id={`block-${block.id}`} className="text-lg font-semibold">
                      {t('workout.circuit')}
                    </h2>
                    {showBlockCount ? (
                      <span className="text-sm text-ink-muted tabular-nums">
                        {blockDone} / {blockTotal}
                      </span>
                    ) : null}
                  </div>

                  <ExerciseSummaryList
                    exercises={block.exercises}
                    pastPerformance={pastPerformance}
                  />

                  <RoundsList
                    rounds={block.rounds}
                    exercises={block.exercises}
                    entries={entries}
                    holdOf={holdOf}
                    onStartHold={startSetHold}
                    onResetHold={cancelHold}
                    onToggle={(exercise, roundIndex) => toggleEntry(exercise.id, roundIndex)}
                    onUpdate={updateEntry}
                  />
                </section>
              </li>
            )
          })}
        </ol>
      </div>

      <WorkoutBar
        actionRef={actionRef}
        pauseRef={pauseRef}
        paused={paused}
        onPause={startedAt === null ? null : pauseWorkout}
        pausedLeft={pausedLeft}
        onHeight={updateBarHeight}
        resting={resting}
        restRemaining={restRemaining}
        onAdjustRest={(delta) => endRest((current, at) => adjustRest(current, at, delta))}
        onSkipRest={() => endRest((current, at) => skipRest(current, at))}
        restLabel={activity?.kind === 'ready' ? t('workout.getReady') : t('workout.rest')}
        skipLabel={activity?.kind === 'ready' ? t('workout.startNow') : t('workout.skipRest')}
        restNext={currentStep?.label}
        logged={logged}
        onRpe={(rpe) =>
          lastDone && act((current) => rateSet(current, lastDone.key, lastDone.index, rpe))
        }
        onChangeLogged={(patch) => lastDone && updateEntry(lastDone.key, lastDone.index, patch)}
        onUndoLogged={() => lastDone && toggleEntry(lastDone.key, lastDone.index)}
        onUndoBlock={blockUndo ? undoListBlock : null}
        action={action}
        elapsedSeconds={elapsedSeconds}
        doneSets={doneSets}
        totalSets={totalSets}
        nextLabel={startedAt === null ? currentStep?.label : nextStep?.label}
      />
    </div>
  )
}
