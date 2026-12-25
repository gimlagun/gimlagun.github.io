import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useActiveWorkout } from '@/hooks/useActiveWorkout'
import { useNow } from '@/hooks/useNow'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { useToday } from '@/hooks/useToday'
import { SessionSets } from '@/components/SessionSets'
import { BlockTimesList } from '@/components/workout/BlockTimesList'
import { NowPanel, type EndedAmrap, type Tool } from '@/components/workout/NowPanel'
import { NowStrip } from '@/components/workout/NowStrip'
import { RepeatWeekly } from '@/components/workout/RepeatWeekly'
import { RoutineOutline, type OutlineActions } from '@/components/workout/RoutineOutline'
import { SessionLoadsPanel } from '@/components/workout/SessionLoadsPanel'
import { StageFigures } from '@/components/workout/StageFigures'
import { WorkoutBar, type MainAction } from '@/components/workout/WorkoutBar'
import { WorkoutConflict } from '@/components/workout/WorkoutConflict'
import { WorkoutHeader } from '@/components/workout/WorkoutHeader'
import { formatDuration, formatTimeSpan } from '@/lib/format'
import { exerciseLoadKind, exerciseTakesWeight } from '@/lib/exerciseRef'
import { bestWeight } from '@/lib/progression'
import { lastPerformedSets, type PerformanceSource } from '@/lib/history'
import { loadLoggedResults, loggedResultItems } from '@/lib/loggedResults'
import { lastBlockTime } from '@/lib/blockTimes'
import {
  blockEntryKeys,
  blockEquipment,
  blockExercises,
  blockIsEmpty,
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
import { phaseLabel } from '@/lib/roundPhases'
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
  addRound,
  adjustRest,
  blockSeconds,
  canDoLater,
  cancelActivity,
  doLater,
  editSet,
  endAmrap,
  finishListBlock,
  doNow,
  laterMove,
  nowMove,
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
  keepLoggedAway,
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
  compactPrimaryButton,
  dangerButton,
  stageButton,
  inputField,
  primaryButton,
  secondaryButton,
} from '@/lib/styles'
import { primeSounds, playCue } from '@/lib/sounds'
import {
  blockOfStep,
  hasFigures,
  isListBlock,
  timedRoundOf,
  workoutStage,
} from '@/lib/workoutStage'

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

  // What a block finished in one tap looked like before, so a slip can be taken back.
  const [blockUndo, setBlockUndo] = useState<BlockSnapshot | null>(null)
  // A block just moved, until the next logged set or Start: it can be taken back.
  const [moved, setMoved] = useState<{ move: LaterMove; to: 'later' | 'now' } | null>(null)
  const movedText = moved
    ? t(moved.to === 'later' ? 'workout.laterMoved' : 'workout.nowMoved')
    : null
  const [finishError, setFinishError] = useState<string | null>(null)
  // Last set ticked off, so the rest bar can ask for its effort while it rests.
  const [lastDone, setLastDone] = useState<{ key: string; index: number } | null>(null)
  const [pastSessions] = useState(() => loadSessions())
  const [pastPerformance] = useState(loadPastPerformance)
  // What takes the screen from the figure for a moment. ?adjust opens the loads right away.
  const [panel, setPanel] = useState<'routine' | 'loads' | null>(
    searchParams.get('adjust') === '1' ? 'loads' : null,
  )
  const showRoutine = panel === 'routine'
  // What screen readers hear about the rest; the ticking number stays silent.
  const [restNews, setRestNews] = useState<{ seconds: number } | 'over' | 'paused' | null>(null)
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
  const showLoads = panel === 'loads' && loadExercises.length > 0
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
  const progressRef = useRef<StepProgress | null>(null)
  const routineListRef = useRef<HTMLDivElement>(null)
  const loadsButtonRef = useRef<HTMLButtonElement>(null)
  const loadsHeadingRef = useRef<HTMLHeadingElement>(null)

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

  // The map opens where the user is, with what is done above it and what is left below.
  const currentBlockId = currentStep ? blockOfStep(routine, currentStep)?.id : undefined
  useEffect(() => {
    // Only the list scrolls: scrollIntoView would also move the page.
    const list = routineListRef.current
    const row = showRoutine ? list?.querySelector('[data-current]') : null
    if (!list || !row) {
      return
    }

    const rowRect = row.getBoundingClientRect()
    const offset = rowRect.top - list.getBoundingClientRect().top
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    list.scrollTo({
      top: list.scrollTop + offset - Math.max(0, (list.clientHeight - rowRect.height) / 2),
      behavior: reducedMotion ? 'auto' : 'smooth',
    })
  }, [currentBlockId, showRoutine])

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
      // A tap on its way to Skip rest must not log the set that Done now stands for.
      lastDoneTapRef.current = Date.now()
    }
  }, [restKey, activity])

  const restMessage = movedText
    ? movedText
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

  /** The main button changes with the workout, so a tap right after the last one does nothing. */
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

  function dismissAway() {
    // Closed from the keyboard, its button must not take the focus with it.
    if (document.activeElement?.closest('[data-away-notice]')) {
      ;(actionRef.current ?? headingRef.current)?.focus()
    }
    act((current) => keepLoggedAway(current))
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

  function adjustRestBy(seconds: number) {
    focusWasInRestRef.current = Boolean(document.activeElement?.closest('[data-rest-controls]'))
    act((current, at) => adjustRest(current, at, seconds))
  }

  function skipRestNow() {
    if (!freshTap()) {
      return
    }

    // The button may give way to Pause alone: the focus must not vanish with it.
    focusWasInRestRef.current = document.activeElement === actionRef.current
    act((current, at) => skipRest(current, at))
  }

  function startTimedRoundNow() {
    primeSounds()
    lastDoneTapRef.current = Date.now()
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
    lastDoneTapRef.current = Date.now()
    setMoved(null)
    act((current, at) => startHold(current, at, key, index))
  }

  /** Leaves the current block for the end of the session; whatever led into it is cancelled. */
  /** Moves a block and says so. The cancelled rest is no news: the move is. */
  function moveBlock(
    to: 'later' | 'now',
    find: (current: ActiveWorkout, at: number) => LaterMove | null,
    apply: (current: ActiveWorkout, at: number) => ActiveWorkout,
  ) {
    const wasResting = isResting(workout)
    let move: LaterMove | null = null
    act((current, at) => {
      move = find(current, at)
      return apply(current, at)
    })

    if (move) {
      restCancelledRef.current = wasResting
      setLastDone(null)
      setMoved({ move, to })
    }
  }

  function doBlockNow(blockId: string) {
    moveBlock(
      'now',
      (current, at) => nowMove(current, at, blockId),
      (current, at) => doNow(current, at, blockId),
    )
    // Its figure and its Start are on the stage.
    setPanel(null)
  }

  function undoMove() {
    if (!moved) {
      return
    }

    setMoved(null)
    act((current) => undoDoLater(current, moved.move))
    headingRef.current?.focus()
  }

  function cancelHold() {
    act((current, at) =>
      current.activity?.kind === 'hold' ? cancelActivity(current, at) : current,
    )
  }

  function addRoundTo(blockId: string) {
    setMoved(null)
    act((current, at) => addRound(current, at, blockId))
  }

  const outlineActions: OutlineActions = {
    toggle: toggleEntry,
    update: updateEntry,
    addRound: addRoundTo,
    undoRound: (blockId) => act((current) => removeRound(current, blockId)),
    doNow: doBlockNow,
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

  const progress = workoutProgress(routine, blockClock, doneSets, totalSets)

  const exercises = routine.blocks.flatMap((block) => blockExercises(block))
  const currentBlock = currentStep ? blockOfStep(routine, currentStep) : null
  const timedRound = currentStep ? timedRoundOf(currentBlock, currentStep) : null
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
  const stage = workoutStage({
    workout,
    routine,
    steps,
    currentStep,
    nextStep,
    language,
    now,
  })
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
  // While the loads are being set up the current set is out of sight, so the main button starts
  // the workout instead of logging a set nobody has looked at.
  const settingUp = startedAt === null && showLoads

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
  const roundIdle = timedRound !== null && !resting && !ownRound
  // A block with its own clock does nothing until the user starts it, so there is time to set
  // it up.
  const blockIdle =
    timedRound === null &&
    !resting &&
    currentBlock !== null &&
    !(activity?.kind === 'block' && activity.blockId === currentBlock.id) &&
    (currentBlock.kind === 'emom' ||
      currentBlock.kind === 'amrap' ||
      currentBlock.kind === 'interval' ||
      isListBlock(currentBlock))
  const waiting = roundIdle || blockIdle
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

  const holding = activity?.kind === 'hold'

  /** The one thing to press now, or null while the clock leads. */
  const action = ((): MainAction | null => {
    if (paused) {
      return { label: t('workout.resumeWorkout'), onClick: resumeWorkout }
    }
    if (!currentStep || !currentBlock) {
      return { label: t('workout.finish'), onClick: finishWorkout }
    }
    if (holding && stage.step) {
      const held = stage.step
      return { label: t('workout.markDone'), onClick: () => completeStep(held) }
    }
    if (resting) {
      return {
        label: activity?.kind === 'ready' ? t('workout.startNow') : t('workout.skipRest'),
        onClick: skipRestNow,
      }
    }

    const holdIdle = currentStep.timerCapable && timedRound === null && !isListBlock(currentBlock)
    if (settingUp || (startedAt === null && !waiting && !holdIdle)) {
      return { label: t('workout.startWorkout'), onClick: startFromBar }
    }
    if (roundIdle) {
      return { label: t('workout.startTimer'), onClick: startTimedRoundNow }
    }
    if (blockIdle) {
      return { label: t('workout.startTimer'), onClick: () => startBlockClock(currentBlock.id) }
    }
    if (holdIdle) {
      return {
        label: t('workout.startTimer'),
        onClick: () => startSetHold(currentStep.key, currentStep.index),
      }
    }
    if (currentBlock.kind === 'amrap') {
      return { label: t('workout.completeRound'), onClick: () => addRoundTo(currentBlock.id) }
    }
    if (isListBlock(currentBlock)) {
      return { label: t('workout.finishBlock'), onClick: () => finishList(currentBlock) }
    }
    // A timed interval ends on its own; Done only cuts it short.
    if (currentStep.autoComplete || (timedRound && currentBlock.kind !== 'interval')) {
      return null
    }
    return { label: t('workout.markDone'), onClick: () => completeStep(currentStep) }
  })()

  const amrapRounds = currentBlock?.kind === 'amrap' ? (entries[currentBlock.id]?.length ?? 0) : 0
  const tools: Tool[] = []
  if (holding) {
    tools.push({ label: t('workout.stopTimer'), onClick: cancelHold })
  }
  if (timedRound && ownRound) {
    tools.push({
      label: t('workout.restartRound'),
      onClick: () => {
        primeSounds()
        setMoved(null)
        act((current, at) => restartRound(current, at, timedRound.blockId, timedRound.roundIndex))
      },
    })
  }
  if (currentBlock?.kind === 'amrap' && amrapRounds > 0) {
    tools.push(
      { label: t('workout.undoRound'), onClick: () => outlineActions.undoRound(currentBlock.id) },
      {
        label: t('workout.endAmrap'),
        onClick: () => act((current) => endAmrap(current, currentBlock.id)),
      },
    )
  }
  if (currentBlock && !timedRound && blockClock(currentBlock.id) > 0) {
    tools.push({
      label: t('workout.resetTimer'),
      onClick: () => act((current) => resetBlock(current, currentBlock.id)),
    })
  }
  if (canDoLater(workout, now)) {
    tools.push({
      label: t('workout.doLater'),
      onClick: () => moveBlock('later', laterMove, doLater),
    })
  }

  // The button that opens the loads leaves with them, so the focus moves along.
  function openLoads() {
    flushSync(() => setPanel('loads'))
    loadsHeadingRef.current?.focus()
  }

  function closeLoads() {
    flushSync(() => setPanel(null))
    ;(loadsButtonRef.current ?? headingRef.current)?.focus()
  }

  const listTime = isListBlock(currentBlock)
    ? lastBlockTime(pastSessions, workout.routine.id, currentBlock)
    : null
  // The screen already shows what follows a rest; the weights have nothing after them yet.
  const nextLabel = stage.nextPhase
    ? phaseLabel(stage.nextPhase, t, language)
    : stage.state === 'now'
      ? (nextStep?.label ?? null)
      : null
  const figures = hasFigures(stage)
  const browsing = showRoutine || showLoads

  // One screen that never scrolls: the figure and the clock are always in sight, whether the
  // device is on the floor or on the wall. A panel takes the room it needs, and the workout goes
  // on in one row above it.
  return (
    <div
      data-workout-stage
      className="flex h-dvh min-h-80 w-full flex-col pt-[env(safe-area-inset-top)] wide:pl-[env(safe-area-inset-left)]"
    >
      <WorkoutHeader
        name={routine.name}
        doneSets={doneSets}
        totalSets={totalSets}
        progress={progress}
        elapsedSeconds={sessionSeconds(workout, now)}
        showRoutine={showRoutine}
        onToggleRoutine={() => setPanel(showRoutine ? null : 'routine')}
        awaySets={workout.loggedAway?.sets.length ?? 0}
        onUndoAway={undoAway}
        onDismissAway={dismissAway}
      />

      <div
        className={`grid min-h-0 flex-1 ${
          figures
            ? `${browsing ? 'grid-rows-[minmax(0,1fr)]' : stage.items.length > 1 ? 'grid-rows-[minmax(46%,1fr)_minmax(0,auto)]' : 'grid-rows-[minmax(34%,1fr)_minmax(0,auto)]'} wide:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] wide:grid-rows-[minmax(0,1fr)]`
            : 'mx-auto w-full max-w-5xl grid-rows-[minmax(0,1fr)]'
        }`}
      >
        {figures ? <StageFigures stage={stage} beside={browsing} /> : null}

        <div
          className={`flex min-h-0 min-w-0 flex-col ${figures || browsing ? '' : 'justify-between *:first:my-auto'}`}
        >
          {browsing ? (
            <NowStrip stage={stage} headingRef={headingRef} paused={paused} />
          ) : (
            <NowPanel
              stage={stage}
              headingRef={headingRef}
              workout={workout}
              paused={paused}
              resting={resting}
              loadsButtonRef={loadsButtonRef}
              onOpenLoads={startedAt === null && loadExercises.length > 0 ? openLoads : null}
              amrapRounds={amrapRounds}
              equipment={equipment}
              endedAmrap={endedAmrap}
              onEndedAmrap={(change, blockId) =>
                change === 'add' ? addRoundTo(blockId) : outlineActions.undoRound(blockId)
              }
              lastTime={listTime}
              tools={tools}
              moved={movedText}
              pastPerformance={pastPerformance}
              onUndoMoved={undoMove}
              onAdjustRest={adjustRestBy}
              onChange={(step, patch) => updateEntry(step.key, step.index, patch)}
            />
          )}

          {showLoads ? (
            <SessionLoadsPanel
              exercises={loadExercises}
              lastLoads={lastLoads}
              headingRef={loadsHeadingRef}
              onClose={closeLoads}
              onChange={updateLoad}
            />
          ) : null}

          <div
            id="full-routine"
            ref={routineListRef}
            className={`min-h-0 flex-1 overflow-y-auto overscroll-contain ${showRoutine ? '' : 'hidden'}`}
          >
            {showRoutine ? (
              <>
                <RoutineOutline
                  workout={workout}
                  routine={routine}
                  currentBlock={currentBlock}
                  pastPerformance={pastPerformance}
                  actions={outlineActions}
                />
                {/* The end of the list is the end of the workout, also when it comes early. */}
                <div className="flex flex-wrap items-center justify-center gap-2 px-4 pt-2 pb-4">
                  {/* Once everything is done it is the main button instead. */}
                  {currentStep || paused ? (
                    <button type="button" onClick={finishWorkout} className={stageButton}>
                      {t('workout.finish')}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(t('workout.discardConfirm'))) {
                        clearActiveWorkout()
                        navigate('/routines')
                      }
                    }}
                    className={dangerButton}
                  >
                    {t('workout.discard')}
                  </button>
                </div>
              </>
            ) : null}
          </div>

          <WorkoutBar
            actionRef={actionRef}
            pauseRef={pauseRef}
            onPause={startedAt === null || paused ? null : pauseWorkout}
            resting={resting && !paused}
            logged={browsing ? null : logged}
            onRpe={(rpe) =>
              lastDone && act((current) => rateSet(current, lastDone.key, lastDone.index, rpe))
            }
            onChangeLogged={(patch) => lastDone && updateEntry(lastDone.key, lastDone.index, patch)}
            onUndoLogged={() => lastDone && toggleEntry(lastDone.key, lastDone.index)}
            onUndoBlock={blockUndo && !browsing ? undoListBlock : null}
            action={
              action && {
                ...action,
                onClick: () => {
                  // The workout begins on the figure, not on the panel it was prepared in.
                  if (startedAt === null) {
                    setPanel(null)
                  }
                  action.onClick()
                },
              }
            }
            nextLabel={browsing ? null : nextLabel}
            error={finishError}
          />
        </div>
      </div>
    </div>
  )
}
