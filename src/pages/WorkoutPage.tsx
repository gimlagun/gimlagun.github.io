import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { useToday } from '@/hooks/useToday'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { SessionSets } from '@/components/SessionSets'
import { BlockTimer, EmomTimer } from '@/components/workout/BlockTimers'
import {
  ExerciseDetails,
  ExerciseSummaryList,
  LastPerformanceHint,
} from '@/components/workout/ExerciseInfo'
import { NowCard, type EndedAmrap, type TimedRound } from '@/components/workout/NowCard'
import { RoundsList } from '@/components/workout/RoundsList'
import { SessionLoadsPanel } from '@/components/workout/SessionLoadsPanel'
import { SetCard } from '@/components/workout/SetCard'
import { WorkoutBar } from '@/components/workout/WorkoutBar'
import { WorkoutConflict } from '@/components/workout/WorkoutConflict'
import { formatDuration, formatTimeSpan } from '@/lib/format'
import { exerciseLoadKind, exerciseName } from '@/lib/exerciseRef'
import { lastPerformedSets } from '@/lib/history'
import { loadLoggedResults, loggedResultItems } from '@/lib/loggedResults'
import { formatMetricValue } from '@/lib/metrics'
import {
  blockEntryKeys,
  blockEquipment,
  blockExercises,
  blockIsEmpty,
  blockTotalEntries,
  blockTransitionSeconds,
  entryOccurrence,
  routineTotalSets,
} from '@/lib/blocks'
import {
  clearActiveWorkout,
  loadActiveWorkout,
  loadConflictingWorkout,
  saveActiveWorkout,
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
import { blockRoundPhases } from '@/lib/roundPhases'
import {
  applySessionLoads,
  buildSession,
  buildSteps,
  changedLoads,
  countDoneSets,
  initialEntries,
  isStepDone,
  stepCue,
  timerElapsedSeconds,
  unrunAmraps,
  workoutProgress,
  type StepProgress,
  type WorkoutStep,
} from '@/lib/workout'
import {
  appendSession,
  loadSessions,
  saveSessions,
  type Exercise,
  type RoundTimer,
  type Routine,
  type RoutineBlock,
  type SessionLoads,
  type SessionPlanContext,
  type SetEntry,
  type StoredTimer,
  type WorkoutSession,
} from '@/lib/routines'
import { compactPrimaryButton, inputField, primaryButton, secondaryButton } from '@/lib/styles'
import { playCountdownTick, playCue, primeSounds } from '@/lib/sounds'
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

type AssignableSlot = { plan: TrainingPlan; weekIndex: number; weekday: number }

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
        slots.push({ plan, weekIndex, weekday: slot.weekday })
      }
    }
  }

  return slots
}

/** Taps on Done closer together than this are one tap. */
const DOUBLE_TAP_MS = 500

/** Time to put the device down and get into position before work timed to the second. */
const LEAD_IN_SECONDS = 10

/** Work shorter than this loses too much of itself to the way back from the screen. */
const SHORT_WORK_SECONDS = 120

function needsLeadIn(round: TimedRound): boolean {
  const first = round.exercises[0]
  const seconds = first
    ? first.target.metric === 'time'
      ? first.target.value
      : null
    : round.durationSeconds
  return seconds !== null && seconds < SHORT_WORK_SECONDS
}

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
    routineId ? loadConflictingWorkout(routineId) : null,
  )
  const [error, setError] = useState<string | null>(null)

  const next = routineId ? getRoutine(routineId) : undefined
  // A draft whose routine was deleted cannot be resumed, so it blocks nothing.
  const running = conflict ? getRoutine(conflict.routineId) : undefined

  if (!conflict || !running || !next) {
    return <WorkoutScreen />
  }

  const loaded = applySessionLoads(running, conflict.loads)
  const doneSets = countDoneSets(loaded, conflict.entries)
  const record = buildSession({
    routine: loaded,
    entries: conflict.entries,
    startedAt: conflict.startedAt ?? Date.now(),
    plan: conflict.plan,
    language: i18n.resolvedLanguage ?? i18n.language,
  })

  function finishRunning() {
    const missingAmraps = unrunAmraps(loaded, conflict?.entries ?? {}, conflict?.blockTimers ?? {})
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

function WorkoutScreen() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { routineId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { getRoutine, updateRoutine } = useRoutines()
  const { getPlan, activePlans } = usePlans()
  const today = useToday()

  const baseRoutine = routineId ? getRoutine(routineId) : undefined
  const unit = useWeightUnit()

  const [initial] = useState(() => (baseRoutine ? loadActiveWorkout(baseRoutine) : null))
  // Loads picked for this session, applied over the weights the routine prescribes.
  const [loads, setLoads] = useState<SessionLoads>(() => initial?.loads ?? {})
  const routine = useMemo(
    () => (baseRoutine ? applySessionLoads(baseRoutine, loads) : undefined),
    [baseRoutine, loads],
  )
  // The clock only runs once the workout starts: pressing start or logging the first work.
  const [startedAt, setStartedAt] = useState<number | null>(() => initial?.startedAt ?? null)
  const [planContext, setPlanContext] = useState<SessionPlanContext | null>(() => {
    if (!routine) {
      return null
    }

    // Until the workout starts, the link that opened it decides the plan day.
    return initial && initial.startedAt !== null
      ? initial.plan
      : planContextFromParams(searchParams, routine, getPlan)
  })
  const [assignSlots] = useState(() =>
    planContext ? [] : collectAssignableSlots(activePlans, loadSessions(), today),
  )
  const [assignChoice, setAssignChoice] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const [entries, setEntries] = useState<Record<string, SetEntry[]>>(
    () => initial?.entries ?? (routine ? initialEntries(routine) : {}),
  )
  const [restEndsAt, setRestEndsAt] = useState<number | null>(() => {
    const saved = initial?.restEndsAt
    return saved && saved > Date.now() ? saved : null
  })
  const [restRemaining, setRestRemaining] = useState(0)
  const [workEndsAt, setWorkEndsAt] = useState<number | null>(() => {
    const saved = initial?.workEndsAt
    return saved && saved > Date.now() ? saved : null
  })
  const [workRemaining, setWorkRemaining] = useState(0)
  const [roundTimer, setRoundTimer] = useState<RoundTimer | null>(() => {
    const saved = initial?.roundTimer
    return saved && (saved.pausedMs !== undefined || saved.endsAt > Date.now()) ? saved : null
  })
  // Timed rounds follow each other on their own only once the user has started one.
  const [roundsRunning, setRoundsRunning] = useState(
    () => restEndsAt !== null || roundTimer !== null,
  )
  // The running countdown leads into a block that starts on its own.
  const [armed, setArmed] = useState(() => initial?.armed === true && restEndsAt !== null)
  const [blockTimers, setBlockTimers] = useState<Record<string, StoredTimer>>(
    () => initial?.blockTimers ?? {},
  )
  // What a block finished in one tap looked like before, so a slip can be taken back.
  const [blockUndo, setBlockUndo] = useState<{
    blockId: string
    entries: Record<string, SetEntry[]>
    timer: StoredTimer | undefined
  } | null>(null)
  const [session, setSession] = useState<WorkoutSession | null>(null)
  // Kept when the user goes back from the summary, so the note is not lost.
  const [sessionNotes, setSessionNotes] = useState('')
  const [finishError, setFinishError] = useState<string | null>(null)
  // Last set ticked off, so the rest bar can ask for its effort while it rests.
  const [lastDone, setLastDone] = useState<{ key: string; index: number } | null>(null)
  const [pastPerformance] = useState(() => [
    ...loadSessions(),
    ...loadLoggedResults().map((result) => ({
      finishedAt: result.performedAt,
      items: loggedResultItems(result),
    })),
  ])
  const [showRoutine, setShowRoutine] = useState(false)
  // null follows the default (shown before the workout starts); ?adjust also shows it later.
  const [loadsOpen, setLoadsOpen] = useState<boolean | null>(
    searchParams.get('adjust') === '1' ? true : null,
  )
  const [loadsSaved, setLoadsSaved] = useState(false)
  // What screen readers hear about the rest; the ticking number stays silent.
  const [restNews, setRestNews] = useState<{ seconds: number } | 'over' | null>(null)
  const [barHeight, setBarHeight] = useState(0)
  const updateBarHeight = useCallback((height: number) => setBarHeight(height), [])
  const actionRef = useRef<HTMLButtonElement>(null)
  const headingRef = useRef<HTMLParagraphElement>(null)
  const restoreFocusRef = useRef(false)
  const lastDoneTapRef = useRef(0)

  const finished = session !== null
  const elapsedSeconds = startedAt === null ? 0 : Math.max(0, Math.floor((now - startedAt) / 1000))
  const totalSets = useMemo(() => (routine ? routineTotalSets(routine) : 0), [routine])
  const doneSets = useMemo(
    () => (routine ? countDoneSets(routine, entries) : 0),
    [routine, entries],
  )
  const steps = useMemo(
    () => (routine ? buildSteps(routine, t, language) : []),
    [routine, t, language],
  )
  const loadExercises = useMemo(() => {
    if (!routine) {
      return []
    }

    const unique = new Map<string, Exercise>()
    for (const block of routine.blocks) {
      for (const exercise of blockExercises(block)) {
        if (!unique.has(exercise.id)) {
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
      if (weights.length > 0) {
        result[exercise.id] = Math.max(...weights)
      }
    }
    return result
  }, [loadExercises, pastPerformance, language])
  const currentStep = steps.find((step) => !isStepDone(step, entries, blockTimers))
  const currentStepId = currentStep ? `${currentStep.key}:${currentStep.index}` : null
  const progressRef = useRef<StepProgress | null>(null)
  const routineListRef = useRef<HTMLOListElement>(null)

  // Announce the beginning of the next step, whether it follows immediately or after rest.
  useEffect(() => {
    if (finished || !routine) {
      return
    }

    const next: StepProgress = {
      stepId: currentStep ? `${currentStep.key}:${currentStep.index}` : null,
      doneSets,
      resting: restEndsAt !== null,
    }

    const previous = progressRef.current
    progressRef.current = next

    const cue = stepCue(previous, next)
    if (cue) {
      playCue(cue)
    }
  }, [finished, routine, currentStep, doneSets, restEndsAt])

  useEffect(() => {
    if (finished || !currentStepId) {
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
  }, [currentStepId, finished, showRoutine])

  useEffect(() => {
    if (finished || startedAt === null) {
      return
    }

    setNow(Date.now())
    const interval = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(interval)
  }, [finished, startedAt])

  useEffect(() => {
    if (restEndsAt === null) {
      return
    }

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000))
      setRestRemaining(remaining)
      if (remaining === 0) {
        endRest()
      }
    }

    tick()
    const interval = window.setInterval(tick, 250)
    return () => window.clearInterval(interval)
  }, [restEndsAt])

  // Focus that was inside the rest controls must not vanish with them.
  useEffect(() => {
    if (restEndsAt === null && restoreFocusRef.current) {
      restoreFocusRef.current = false
      ;(actionRef.current ?? headingRef.current)?.focus()
    }
  }, [restEndsAt])

  useEffect(() => {
    if (workEndsAt === null) {
      return
    }

    let completed = false

    const tick = () => {
      if (completed) {
        return
      }

      const remaining = Math.max(0, Math.ceil((workEndsAt - Date.now()) / 1000))
      setWorkRemaining(remaining)

      if (remaining === 0) {
        completed = true
        playCue('done')
        setWorkEndsAt(null)
      }
    }

    tick()
    const interval = window.setInterval(tick, 250)
    return () => window.clearInterval(interval)
  }, [workEndsAt])

  useEffect(() => {
    if (finished || typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
      return
    }

    let sentinel: WakeLockSentinel | null = null
    let cancelled = false

    const request = async () => {
      try {
        const lock = await navigator.wakeLock.request('screen')
        if (cancelled) {
          void lock.release()
          return
        }

        sentinel = lock
        lock.addEventListener('release', () => {
          sentinel = null
        })
      } catch {
        // Wake lock can be denied (battery saver, background tab); the workout still works.
      }
    }

    void request()

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && sentinel === null) {
        void request()
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', handleVisibility)
      void sentinel?.release()
      sentinel = null
    }
  }, [finished])

  useEffect(() => {
    if (!routine || session) {
      return
    }

    saveActiveWorkout({
      routineId: routine.id,
      startedAt,
      entries,
      restEndsAt,
      workEndsAt,
      roundTimer,
      armed,
      blockTimers,
      loads,
      plan: planContext,
    })
  }, [
    routine,
    startedAt,
    entries,
    restEndsAt,
    workEndsAt,
    roundTimer,
    armed,
    blockTimers,
    loads,
    session,
    planContext,
  ])

  // The last seconds are counted out loud, so nobody has to watch the rest.
  useEffect(() => {
    if (restEndsAt !== null) {
      playCountdownTick(restRemaining)
    }
  }, [restEndsAt, restRemaining])

  /** The rest ran out or was skipped. */
  function endRest() {
    restoreFocusRef.current = Boolean(document.activeElement?.closest('[data-rest-controls]'))
    setRestEndsAt(null)
    setRestNews('over')
  }

  function beginRest(seconds: number) {
    setRestEndsAt(Date.now() + seconds * 1000)
    setRestNews({ seconds })
  }

  if (!routine) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-2xl font-semibold">{t('workout.notFound')}</h1>
        <Link to="/routines" className={primaryButton}>
          {t('workout.backToRoutines')}
        </Link>
      </div>
    )
  }

  if (routine.blocks.length === 0 || routine.blocks.every(blockIsEmpty)) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-2xl font-semibold">{t('workout.emptyTitle')}</h1>
        <Link to={`/routines/${routine.id}/edit`} className={primaryButton}>
          {t('workout.editRoutine')}
        </Link>
      </div>
    )
  }

  /** Starts the workout clock once; pressing start or the first logged work does it. */
  function startClock() {
    setStartedAt((previous) => previous ?? Date.now())
  }

  function toggleEntry(
    key: string,
    index: number,
    restAfterSeconds: number,
    durationSeconds: number | null = null,
  ) {
    const completedAt = entries[key]?.[index]?.completedAt ?? null
    const willBeDone = !entries[key]?.[index]?.done

    setEntries((previous) => ({
      ...previous,
      [key]: (previous[key] ?? []).map((entry, entryIndex) =>
        entryIndex === index
          ? {
              ...entry,
              done: !entry.done,
              completedAt: entry.done ? null : Date.now(),
              durationSeconds: entry.done ? null : durationSeconds,
            }
          : entry,
      ),
    }))

    setBlockUndo(null)
    if (willBeDone) {
      startClock()
      setFinishError(null)
      setLastDone({ key, index })

      // Every set gets its own rest, even when it was done before the last one ran out.
      const remainingAfter =
        totalSets - (doneSets + 1) + (routine ? unrunAmraps(routine, entries, blockTimers) : 0)
      if (remainingAfter > 0 && restAfterSeconds > 0) {
        beginRest(restAfterSeconds)
      } else {
        setRestEndsAt(null)
        setRestNews(null)
      }
    } else {
      setRoundsRunning(false)
      setArmed(false)

      // The running rest belongs to the latest set, so undoing that set cancels it.
      const latest = Math.max(
        ...Object.values(entries).flatMap((list) => list.map((entry) => entry.completedAt ?? 0)),
      )
      if (completedAt === latest) {
        setRestEndsAt(null)
        setRestNews(null)
      }
      if (lastDone?.key === key && lastDone.index === index) {
        setLastDone(null)
      }
    }
  }

  /** Effort chips: tapping the selected value again clears it. */
  function setEntryRpe(key: string, index: number, rpe: number) {
    setEntries((previous) => ({
      ...previous,
      [key]: (previous[key] ?? []).map((entry, entryIndex) =>
        entryIndex === index ? { ...entry, rpe: entry.rpe === rpe ? null : rpe } : entry,
      ),
    }))
  }

  function updateEntry(
    key: string,
    index: number,
    patch: Partial<Pick<SetEntry, 'value' | 'weightKg'>>,
  ) {
    setEntries((previous) => ({
      ...previous,
      [key]: (previous[key] ?? []).map((entry, entryIndex) =>
        entryIndex === index ? { ...entry, ...patch } : entry,
      ),
    }))
  }

  /** Applies one load to an exercise for the session: target plus every set not done yet. */
  function updateLoad(exerciseId: string, weightKg: number | null) {
    setLoads((previous) => ({ ...previous, [exerciseId]: weightKg }))
    setEntries((previous) => {
      const list = previous[exerciseId]
      if (!list) {
        return previous
      }

      return {
        ...previous,
        [exerciseId]: list.map((entry) => (entry.done ? entry : { ...entry, weightKg })),
      }
    })
  }

  function adjustRest(deltaSeconds: number) {
    if (restEndsAt === null) {
      return
    }

    const next = restEndsAt + deltaSeconds * 1000
    if (next > Date.now()) {
      setRestEndsAt(next)
    } else {
      endRest()
    }
  }

  function updateBlockTimer(blockId: string, timer: StoredTimer) {
    if (timer.startedAt !== null) {
      startClock()
      setBlockUndo(null)
      // Starting the block by hand, or at the end of its countdown, uses the countdown up.
      if (armed) {
        setArmed(false)
        setRestEndsAt(null)
        setRestNews(null)
      }
    }

    setBlockTimers((previous) => ({ ...previous, [blockId]: timer }))
  }

  /** Leads into the block after `blockId` when it needs neither a tap nor equipment. */
  function transitionAfter(blockId: string): number | null {
    const block = routine?.blocks.find((item) => item.id === blockId)
    const next = block && routine?.blocks[routine.blocks.indexOf(block) + 1]
    if (!block || !next) {
      return null
    }

    // A set left undone further up comes first, and it waits for the user.
    const ownKeys = blockEntryKeys(block)
    const nextStep = steps.find(
      (step) => !ownKeys.includes(step.key) && !isStepDone(step, entries, blockTimers),
    )
    return nextStep && blockEntryKeys(next).includes(nextStep.key)
      ? blockTransitionSeconds(block, next)
      : null
  }

  function flowIntoNextBlock(blockId: string) {
    const seconds = transitionAfter(blockId)
    if (seconds !== null) {
      setRoundsRunning(true)
      setArmed(true)
      beginRest(seconds)
    }
  }

  function startTimedRound(round: TimedRound) {
    primeSounds()
    startClock()
    setBlockUndo(null)
    setRoundsRunning(true)
    if (needsLeadIn(round)) {
      setArmed(true)
      beginRest(LEAD_IN_SECONDS)
    } else {
      setRoundTimer({
        blockId: round.blockId,
        roundIndex: round.roundIndex,
        endsAt: Date.now() + round.durationSeconds * 1000,
      })
    }
  }

  /** Logs everything left in a ladder or for-time block, as prescribed. */
  function finishListBlock(block: RoutineBlock) {
    const tappedAt = Date.now()
    if (tappedAt - lastDoneTapRef.current < DOUBLE_TAP_MS) {
      return
    }
    lastDoneTapRef.current = tappedAt

    primeSounds()
    startClock()
    setLastDone(null)
    setFinishError(null)

    const keys = blockEntryKeys(block)
    const timer = blockTimers[block.id]
    setBlockUndo({
      blockId: block.id,
      entries: Object.fromEntries(keys.map((key) => [key, entries[key] ?? []])),
      timer,
    })
    setEntries((previous) => ({
      ...previous,
      ...Object.fromEntries(
        keys.map((key) => [
          key,
          (previous[key] ?? []).map((entry) =>
            entry.done ? entry : { ...entry, done: true, completedAt: tappedAt },
          ),
        ]),
      ),
    }))
    if (timer) {
      setBlockTimers((previous) => ({
        ...previous,
        [block.id]: { startedAt: null, elapsed: timerElapsedSeconds(timer) },
      }))
    }
  }

  function undoListBlock() {
    if (!blockUndo) {
      return
    }

    const { blockId, timer } = blockUndo
    setEntries((previous) => ({ ...previous, ...blockUndo.entries }))
    if (timer) {
      setBlockTimers((previous) => ({ ...previous, [blockId]: timer }))
    }
    setBlockUndo(null)
  }

  function completeEmomRound(blockId: string, roundIndex: number) {
    startClock()
    setLastDone(null)
    setEntries((previous) => ({
      ...previous,
      [blockId]: (previous[blockId] ?? []).map((entry, index) =>
        index === roundIndex && !entry.done
          ? { ...entry, done: true, completedAt: Date.now() }
          : entry,
      ),
    }))

    if (roundIndex + 1 >= (entries[blockId]?.length ?? 0)) {
      flowIntoNextBlock(blockId)
    }
  }

  function completeTimedRound(round: TimedRound) {
    startClock()
    setLastDone(null)
    setEntries((previous) => {
      const next = { ...previous }

      for (const exercise of round.exercises) {
        next[exercise.id] = (previous[exercise.id] ?? []).map((entry, index) =>
          entryOccurrence(exercise, index) === round.roundIndex
            ? { ...entry, done: true, completedAt: entry.completedAt ?? Date.now() }
            : entry,
        )
      }

      // An interval has no exercises: its rounds are logged under the block.
      if (round.exercises.length === 0) {
        next[round.blockId] = (previous[round.blockId] ?? []).map((entry, index) =>
          index === round.roundIndex
            ? { ...entry, done: true, completedAt: entry.completedAt ?? Date.now() }
            : entry,
        )
      }

      return next
    })

    if (round.roundIndex + 1 >= round.totalRounds) {
      flowIntoNextBlock(round.blockId)
    } else if (round.restAfterSeconds > 0) {
      beginRest(round.restAfterSeconds)
    }
  }

  /** Logs an interval round with the time its clock ran, then clears the clock. */
  function toggleInterval(blockId: string, roundIndex: number, restSeconds: number) {
    // Ticking a round by hand ends its countdown, so undoing it starts afresh.
    const countdown =
      roundTimer?.blockId === blockId && roundTimer.roundIndex === roundIndex ? roundTimer : null
    if (countdown) {
      setRoundTimer(null)
    }

    if (entries[blockId]?.[roundIndex]?.done) {
      toggleEntry(blockId, roundIndex, restSeconds)
      return
    }

    const timer = blockTimers[blockId]
    const block = routine?.blocks.find((item) => item.id === blockId)
    const elapsed =
      countdown && block?.kind === 'interval'
        ? Math.round(
            block.work.value - (countdown.pausedMs ?? countdown.endsAt - Date.now()) / 1000,
          )
        : timer
          ? timerElapsedSeconds(timer)
          : 0

    // Ending the last round early leads into the next block, like its countdown would.
    const transition =
      countdown && block?.kind === 'interval' && roundIndex + 1 >= block.rounds
        ? transitionAfter(blockId)
        : null
    if (transition !== null) {
      setArmed(true)
    }

    toggleEntry(blockId, roundIndex, transition ?? restSeconds, elapsed > 0 ? elapsed : null)

    if (timer) {
      updateBlockTimer(blockId, {
        startedAt: timer.startedAt !== null ? Date.now() : null,
        elapsed: 0,
      })
    }
  }

  function startWorkTimer(step: WorkoutStep) {
    const seconds = entries[step.key]?.[step.index]?.value ?? step.targetValue
    primeSounds()
    startClock()
    setWorkRemaining(seconds)
    setWorkEndsAt(Date.now() + seconds * 1000)
  }

  function completeStep(step: WorkoutStep) {
    const tappedAt = Date.now()
    if (tappedAt - lastDoneTapRef.current < DOUBLE_TAP_MS) {
      return
    }
    lastDoneTapRef.current = tappedAt

    primeSounds()
    setWorkEndsAt(null)
    if (routine?.blocks.some((block) => block.id === step.key && block.kind === 'interval')) {
      toggleInterval(step.key, step.index, step.restAfterSeconds)
    } else {
      toggleEntry(step.key, step.index, step.restAfterSeconds)
    }
  }

  function addRound(key: string) {
    startClock()
    setEntries((previous) => ({
      ...previous,
      [key]: [
        ...(previous[key] ?? []),
        {
          value: null,
          weightKg: null,
          done: true,
          completedAt: Date.now(),
          side: null,
          rpe: null,
          durationSeconds: null,
        },
      ],
    }))
  }

  function undoRound(key: string) {
    setEntries((previous) => ({
      ...previous,
      [key]: (previous[key] ?? []).slice(0, -1),
    }))
  }

  function finishWorkout(activeRoutine: Routine) {
    const record = {
      ...buildSession({
        routine: activeRoutine,
        entries,
        startedAt: startedAt ?? Date.now(),
        plan: planContext,
        language,
      }),
      notes: sessionNotes,
    }

    if (record.items.length === 0) {
      setFinishError(t('workout.finishEmpty'))
      return
    }

    if (!confirmFinish(t, doneSets, totalSets, unrunAmraps(activeRoutine, entries, blockTimers))) {
      return
    }

    if (!appendSession(record)) {
      setFinishError(t('workout.saveError'))
      return
    }

    clearActiveWorkout()
    setFinishError(null)
    setRestEndsAt(null)
    setWorkEndsAt(null)
    setRoundTimer(null)
    setRoundsRunning(false)
    setArmed(false)
    setBlockUndo(null)
    // Stop the block clocks, so going back does not credit time spent on the summary.
    setBlockTimers((previous) =>
      Object.fromEntries(
        Object.entries(previous).map(([id, timer]) => [
          id,
          { startedAt: null, elapsed: timerElapsedSeconds(timer) },
        ]),
      ),
    )
    setSession(record)
  }

  /** Takes the saved session back, so the workout goes on and is saved only once. */
  function backToWorkout() {
    if (!session) {
      return
    }

    saveSessions(loadSessions().filter((item) => item.id !== session.id))
    setSessionNotes(session.notes)
    setPlanContext(session.plan)
    setSession(null)
    setLoadsSaved(false)
  }

  /** Makes this session's weights the ones the routine prescribes from now on. */
  function saveLoadsToRoutine() {
    if (!baseRoutine) {
      return
    }

    updateRoutine(baseRoutine.id, {
      name: baseRoutine.name,
      description: baseRoutine.description,
      blocks: applySessionLoads(baseRoutine, changedLoads(baseRoutine, entries)).blocks,
    })
    setLoadsSaved(true)
  }

  /** The session is already saved, so notes update the stored record directly. */
  function updateSessionNotes(notes: string) {
    if (!session) {
      return
    }

    const next = { ...session, notes }
    setSession(next)
    saveSessions(loadSessions().map((item) => (item.id === next.id ? next : item)))
  }

  /** Credits the saved session to one of the current week's open plan slots. */
  function assignSessionToSlot() {
    if (!session || !assignChoice) {
      return
    }

    const slot = assignSlots.find(
      (item) => `${item.plan.id}:${item.weekIndex}:${item.weekday}` === assignChoice,
    )
    if (!slot) {
      return
    }

    const context = planSlotContext(slot.plan, slot.weekIndex, slot.weekday)

    saveSessions(
      loadSessions().map((item) => (item.id === session.id ? { ...item, plan: context } : item)),
    )
    setSession({ ...session, plan: context })
  }

  if (session) {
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

        {loadsSaved ? (
          <p role="status" className="text-sm font-medium">
            {t('workout.loadsSaved')}
          </p>
        ) : baseRoutine && Object.keys(changedLoads(baseRoutine, entries)).length > 0 ? (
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
                {t('plans.nextUp')}: {t(`planWeek.weekdays.${nextSlot.weekday}`)} ·{' '}
                {nextRoutine.name}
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
                  const routineId = slot.plan.days.find(
                    (day) => day.weekday === slot.weekday,
                  )?.routineId
                  const routineName = routineId
                    ? (getRoutine(routineId)?.name ?? t('plans.missingRoutine'))
                    : ''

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
        ) : null}

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link to="/routines" className={primaryButton}>
            {t('workout.backToRoutines')}
          </Link>
          <button type="button" onClick={backToWorkout} className={secondaryButton}>
            {t('workout.backToWorkout')}
          </button>
          <Link to="/history" className={secondaryButton}>
            {t('workout.viewActivity')}
          </Link>
        </div>
      </div>
    )
  }

  const progress = workoutProgress(routine, blockTimers, doneSets, totalSets)
  const allDone = doneSets >= totalSets && unrunAmraps(routine, entries, blockTimers) === 0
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
        if (isStepDone(step, entries, blockTimers)) {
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
          showWeight: loggedExercise !== undefined,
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

  const currentTimer = currentBlock ? blockTimers[currentBlock.id] : undefined
  const blockClockIdle = !currentTimer || (currentTimer.startedAt === null && !currentTimer.elapsed)
  const roundIdle =
    timedRound !== null &&
    restEndsAt === null &&
    !(roundsRunning && (armed || timedRound.roundIndex > 0)) &&
    !(roundTimer?.blockId === timedRound.blockId && roundTimer.roundIndex === timedRound.roundIndex)
  // The block does nothing until the user starts it, so there is time to set it up.
  const waiting =
    timedRound !== null
      ? roundIdle
      : restEndsAt === null &&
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
    timerElapsedSeconds(blockTimers[previousBlock.id] ?? { startedAt: null, elapsed: 0 }) >=
      previousBlock.durationSeconds
      ? { blockId: previousBlock.id, rounds: entries[previousBlock.id]?.length ?? 0 }
      : null

  const action = ((): { label: string; onClick: () => void } | null => {
    if (settingUp) {
      return { label: t('workout.startWorkout'), onClick: startFromBar }
    }
    if (!currentStep || !currentBlock) {
      return null
    }
    if (currentBlock.kind === 'amrap') {
      return { label: t('workout.completeRound'), onClick: () => addRound(currentBlock.id) }
    }
    if (timedRound && roundIdle) {
      return { label: t('workout.startTimer'), onClick: () => startTimedRound(timedRound) }
    }
    if (waiting) {
      return {
        label: t('workout.startTimer'),
        onClick: () => {
          primeSounds()
          lastDoneTapRef.current = Date.now()
          updateBlockTimer(currentBlock.id, { startedAt: Date.now(), elapsed: 0 })
        },
      }
    }
    if (isListBlock(currentBlock)) {
      return { label: t('workout.finishBlock'), onClick: () => finishListBlock(currentBlock) }
    }
    // A timed interval ends on its own; Done only cuts it short.
    if (
      currentStep.autoComplete ||
      (timedRound && (currentBlock.kind !== 'interval' || restEndsAt !== null))
    ) {
      return null
    }
    return { label: t('workout.markDone'), onClick: () => completeStep(currentStep) }
  })()

  return (
    <div
      className="flex flex-col gap-8 pb-56 not-tall:gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-10"
      style={barHeight ? { paddingBottom: barHeight + 16 } : undefined}
    >
      <p role="status" className="sr-only">
        {restNews === null
          ? ''
          : restNews === 'over'
            ? currentStep
              ? t('workout.restOver', { next: currentStep.label })
              : t('workout.restOverDone')
            : t('workout.restStarted', { time: formatTimeSpan(restNews.seconds) })}
      </p>
      <header className="flex flex-col gap-4 not-tall:gap-2 lg:col-span-2 lg:row-start-1">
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
          currentStep={currentStep}
          currentBlock={currentBlock}
          currentExercise={currentExercise}
          entries={entries}
          timer={currentBlock ? blockTimers[currentBlock.id] : undefined}
          pastPerformance={pastPerformance}
          timedRound={timedRound}
          workEndsAt={workEndsAt}
          workRemaining={workRemaining}
          restEndsAt={restEndsAt}
          roundTimer={roundTimer}
          roundsRunning={roundsRunning}
          armed={armed}
          equipment={equipment}
          endedAmrap={endedAmrap}
          onStopWork={() => setWorkEndsAt(null)}
          onStartWork={startWorkTimer}
          onChange={(step, patch) => updateEntry(step.key, step.index, patch)}
          onTimerChange={updateBlockTimer}
          onEmomRound={completeEmomRound}
          onUndoRound={undoRound}
          onAddRound={addRound}
          onRoundStart={startTimedRound}
          onRoundClockChange={(round, clock) => {
            startClock()
            setBlockUndo(null)
            setRoundsRunning(true)
            setArmed(false)
            setRoundTimer({ blockId: round.blockId, roundIndex: round.roundIndex, ...clock })
          }}
          onRoundComplete={(round) => {
            setRoundTimer(null)
            completeTimedRound(round)
          }}
        />

        <div className="order-3 flex flex-wrap items-center gap-3">
          {finishError ? (
            <p role="alert" className="w-full text-sm font-medium text-danger">
              {finishError}
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => finishWorkout(routine)}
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
                              onToggle={() =>
                                toggleEntry(
                                  block.exercise.id,
                                  index,
                                  block.setDurationSeconds !== null || entry.side === 'left'
                                    ? 0
                                    : block.restSeconds,
                                )
                              }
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
                        countUp
                        startedAt={blockTimers[block.id]?.startedAt ?? null}
                        elapsedBase={blockTimers[block.id]?.elapsed ?? 0}
                        onChange={(timer) => updateBlockTimer(block.id, timer)}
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
                            onToggle={() => toggleInterval(block.id, roundIndex, block.restSeconds)}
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
              const timeUp = (blockTimers[block.id]?.elapsed ?? 0) >= block.durationSeconds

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
                        seconds={block.durationSeconds}
                        startedAt={blockTimers[block.id]?.startedAt ?? null}
                        elapsedBase={blockTimers[block.id]?.elapsed ?? 0}
                        onChange={(timer) => updateBlockTimer(block.id, timer)}
                        onComplete={() =>
                          updateBlockTimer(block.id, {
                            startedAt: null,
                            elapsed: block.durationSeconds,
                          })
                        }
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
                          onClick={() => addRound(block.id)}
                          className={primaryButton}
                        >
                          {t('workout.completeRound')}
                        </button>
                        {rounds.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => undoRound(block.id)}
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
                        everySeconds={block.everySeconds}
                        rounds={block.rounds}
                        roundsDone={roundsDone}
                        startedAt={blockTimers[block.id]?.startedAt ?? null}
                        elapsedBase={blockTimers[block.id]?.elapsed ?? 0}
                        onChange={(timer) => updateBlockTimer(block.id, timer)}
                        onRoundComplete={(roundIndex) => completeEmomRound(block.id, roundIndex)}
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
                      restAfterExercise={() => 0}
                      onToggle={(exercise, roundIndex, rest) =>
                        toggleEntry(exercise.id, roundIndex, rest)
                      }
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
                          countUp
                          startedAt={blockTimers[block.id]?.startedAt ?? null}
                          elapsedBase={blockTimers[block.id]?.elapsed ?? 0}
                          onChange={(timer) => updateBlockTimer(block.id, timer)}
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
                      restAfterExercise={() => 0}
                      onToggle={(exercise, roundIndex, rest) =>
                        toggleEntry(exercise.id, roundIndex, rest)
                      }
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
                    restAfterExercise={(exerciseIndex) =>
                      block.roundDurationSeconds !== null
                        ? 0
                        : exerciseIndex === block.exercises.length - 1
                          ? block.restBetweenRoundsSeconds
                          : block.restBetweenExercisesSeconds
                    }
                    onToggle={(exercise, roundIndex, rest) =>
                      toggleEntry(exercise.id, roundIndex, rest)
                    }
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
        onHeight={updateBarHeight}
        restEndsAt={restEndsAt}
        restRemaining={restRemaining}
        onAdjustRest={adjustRest}
        onSkipRest={endRest}
        restLabel={armed ? t('workout.getReady') : t('workout.rest')}
        skipLabel={armed ? t('workout.startNow') : t('workout.skipRest')}
        restNext={currentStep?.label}
        logged={logged}
        onRpe={(rpe) => lastDone && setEntryRpe(lastDone.key, lastDone.index, rpe)}
        onChangeLogged={(patch) => lastDone && updateEntry(lastDone.key, lastDone.index, patch)}
        onUndoLogged={() => lastDone && toggleEntry(lastDone.key, lastDone.index, 0)}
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
