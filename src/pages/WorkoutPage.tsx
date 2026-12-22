import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useRoutines } from '../hooks/useRoutines'
import { useBreakpoint } from '../hooks/useBreakpoint'
import { useWeightUnit } from '../hooks/useWeightUnit'
import { ExerciseFigure } from '../components/ExerciseFigure'
import { SessionSets } from '../components/SessionSets'
import { formatDuration } from '../lib/format'
import { lastPerformedSets, type LastPerformance } from '../lib/history'
import { formatMetricValue } from '../lib/metrics'
import {
  appendSession,
  blockEntryKeys,
  blockExercises,
  blockIsEmpty,
  blockOccurrences,
  blockTotalEntries,
  clearActiveWorkout,
  createId,
  loadActiveWorkout,
  loadSessions,
  routineTotalSets,
  saveActiveWorkout,
  type CircuitBlock,
  type Exercise,
  type Metric,
  type PerformedItem,
  type RoundTimer,
  type Routine,
  type SetEntry,
  type StoredTimer,
  type WorkoutSession,
} from '../lib/routines'
import { primaryButton, secondaryButton } from '../lib/styles'
import { playCue, primeSounds } from '../lib/sounds'
import { toDisplayWeight, toKilograms } from '../lib/units'

function initialEntries(routine: Routine): Record<string, SetEntry[]> {
  const result: Record<string, SetEntry[]> = {}

  for (const block of routine.blocks) {
    if (block.kind === 'interval') {
      result[block.id] = Array.from({ length: block.rounds }, () => ({
        value: block.work.value,
        weightKg: null,
        done: false,
        completedAt: null,
      }))
      continue
    }

    if (block.kind === 'amrap') {
      result[block.id] = []
      continue
    }

    if (block.kind === 'emom') {
      result[block.id] = Array.from({ length: block.rounds }, () => ({
        value: null,
        weightKg: null,
        done: false,
        completedAt: null,
      }))
      continue
    }

    if (block.kind === 'ladder') {
      for (const exercise of block.exercises) {
        result[exercise.id] = block.scheme.map((value) => ({
          value,
          weightKg: exercise.target.weightKg,
          done: false,
          completedAt: null,
        }))
      }
      continue
    }

    for (const exercise of blockExercises(block)) {
      result[exercise.id] = Array.from({ length: blockOccurrences(block) }, () => ({
        value: exercise.target.value,
        weightKg: exercise.target.weightKg,
        done: false,
        completedAt: null,
      }))
    }
  }

  return result
}

type WorkoutStep = {
  key: string
  index: number
  label: string
  metric: Metric
  targetValue: number
  weightKg: number | null
  restAfterSeconds: number
  timerCapable: boolean
  /** The block's own clock completes this step; no manual check. */
  autoComplete?: boolean
}

const compactButton =
  'inline-flex min-h-10 items-center justify-center rounded-lg border border-line px-3 text-xs font-semibold transition-colors hover:bg-surface'

const compactPrimaryButton =
  'inline-flex min-h-10 items-center justify-center rounded-lg bg-accent px-3 text-xs font-semibold text-accent-ink transition-opacity hover:opacity-90'

function SetCard({
  title,
  name,
  metric,
  entry,
  contextLabel,
  showWeight = true,
  onToggle,
  onChange,
}: {
  title: string
  name: string
  metric: Metric
  entry: SetEntry
  contextLabel: string
  showWeight?: boolean
  onToggle: () => void
  onChange: (patch: Partial<Pick<SetEntry, 'value' | 'weightKg'>>) => void
}) {
  const { t } = useTranslation()
  const unit = useWeightUnit()
  const metricLabel = t(`metrics.${metric}`)
  const timed = metric === 'time'
  const target = timed && entry.value !== null && entry.value > 0 ? entry.value : null
  const [timerStartedAt, setTimerStartedAt] = useState<number | null>(null)
  const [timerElapsed, setTimerElapsed] = useState(0)
  const completedRef = useRef(false)
  const onToggleRef = useRef(onToggle)
  onToggleRef.current = onToggle
  const entryDoneRef = useRef(entry.done)
  entryDoneRef.current = entry.done

  useEffect(() => {
    if (timerStartedAt === null || target === null) {
      return
    }

    const tick = () => {
      const next = Math.floor((Date.now() - timerStartedAt) / 1000)
      setTimerElapsed(next)

      if (next >= target && !completedRef.current) {
        completedRef.current = true
        setTimerStartedAt(null)
        playCue('done')
        if (!entryDoneRef.current) {
          onToggleRef.current()
        }
      }
    }
    tick()
    const interval = window.setInterval(tick, 250)
    return () => window.clearInterval(interval)
  }, [timerStartedAt, target])

  function resetTimer() {
    setTimerStartedAt(null)
    setTimerElapsed(0)
    completedRef.current = false
  }

  const remaining =
    target === null ? null : entry.done ? target : Math.max(0, target - timerElapsed)

  return (
    <div
      className={`rounded-xl border p-3 transition-colors ${
        entry.done ? 'border-accent bg-accent-soft' : 'border-line bg-surface'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold">{title}</span>
        {timed ? (
          <span className="font-mono text-sm font-semibold tabular-nums">
            {remaining === null ? '--:--' : formatDuration(remaining)}
          </span>
        ) : (
          <input
            type="checkbox"
            checked={entry.done}
            onChange={onToggle}
            aria-label={`${name} · ${contextLabel}`}
            className="size-6 shrink-0 accent-accent"
          />
        )}
      </div>

      <div className={`mt-2 grid gap-2 ${showWeight ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-ink-muted">{metricLabel}</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            value={entry.value ?? ''}
            onChange={(event) => {
              const parsed = Number.parseFloat(event.target.value)
              onChange({ value: Number.isNaN(parsed) ? null : parsed })
            }}
            aria-label={`${name} · ${contextLabel} · ${metricLabel}`}
            className="h-10 w-full rounded-lg border border-line bg-surface-raised px-2 text-sm text-ink"
          />
        </label>
        {showWeight ? (
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-ink-muted">
              {t('workout.weightLabel', { unit })}
            </span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step={unit === 'kg' ? 0.5 : 1}
              value={toDisplayWeight(entry.weightKg, unit) ?? ''}
              onChange={(event) => {
                const parsed = Number.parseFloat(event.target.value)
                onChange({
                  weightKg: Number.isNaN(parsed)
                    ? null
                    : Math.max(0, toKilograms(parsed, unit) ?? 0),
                })
              }}
              aria-label={`${name} · ${contextLabel} · ${t('workout.weightLabel', { unit })}`}
              className="h-10 w-full rounded-lg border border-line bg-surface-raised px-2 text-sm text-ink"
            />
          </label>
        ) : null}
      </div>

      {timed ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {entry.done ? (
            <button
              type="button"
              onClick={() => {
                resetTimer()
                onToggle()
              }}
              aria-label={`${name} · ${contextLabel} · ${t('workout.undoSet')}`}
              className={compactButton}
            >
              {t('workout.undoSet')}
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={target === null}
                onClick={() => {
                  if (timerStartedAt === null) {
                    primeSounds()
                    setTimerStartedAt(Date.now() - timerElapsed * 1000)
                  } else {
                    setTimerStartedAt(null)
                  }
                }}
                aria-label={`${name} · ${contextLabel} · ${
                  timerStartedAt === null ? t('workout.startTimer') : t('workout.pauseTimer')
                }`}
                className={compactButton}
              >
                {timerStartedAt === null ? t('workout.startTimer') : t('workout.pauseTimer')}
              </button>
              {timerElapsed > 0 ? (
                <button
                  type="button"
                  onClick={resetTimer}
                  aria-label={`${name} · ${contextLabel} · ${t('workout.resetTimer')}`}
                  className={compactButton}
                >
                  {t('workout.resetTimer')}
                </button>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}

function BlockTimer({
  seconds = 0,
  countUp = false,
  startedAt,
  elapsedBase,
  onChange,
  onComplete,
}: {
  seconds?: number
  countUp?: boolean
  startedAt: number | null
  elapsedBase: number
  onChange: (timer: StoredTimer) => void
  onComplete?: () => void
}) {
  const { t } = useTranslation()
  const [elapsed, setElapsed] = useState(elapsedBase)
  const alertedRef = useRef(false)
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  useEffect(() => {
    if (startedAt === null) {
      return
    }

    const tick = () => {
      const next = Math.floor((Date.now() - startedAt) / 1000)
      setElapsed(next)
      if (!countUp && !alertedRef.current && next >= seconds) {
        alertedRef.current = true
        playCue('done')
        onCompleteRef.current?.()
      }
    }
    tick()
    const interval = window.setInterval(tick, 250)
    return () => window.clearInterval(interval)
  }, [startedAt, countUp, seconds])

  const remaining = countUp ? elapsed : Math.max(0, seconds - elapsed)
  const finished = !countUp && seconds > 0 && elapsed >= seconds

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-3">
      <div>
        <p className="text-xs font-medium text-ink-muted">
          {countUp ? t('workout.elapsed') : t('workout.remaining')}
        </p>
        <p className="font-mono text-2xl font-semibold tabular-nums">{formatDuration(remaining)}</p>
      </div>
      <div className="flex items-center gap-2">
        {startedAt === null ? (
          finished ? null : (
            <button
              type="button"
              onClick={() => {
                primeSounds()
                onChange({ startedAt: Date.now() - elapsed * 1000, elapsed })
              }}
              className={secondaryButton}
            >
              {t('workout.startTimer')}
            </button>
          )
        ) : (
          <button
            type="button"
            onClick={() => onChange({ startedAt: null, elapsed })}
            className={secondaryButton}
          >
            {t('workout.pauseTimer')}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setElapsed(0)
            alertedRef.current = false
            onChange({ startedAt: null, elapsed: 0 })
          }}
          className={secondaryButton}
        >
          {t('workout.resetTimer')}
        </button>
      </div>
    </div>
  )
}

function EmomTimer({
  everySeconds,
  rounds,
  roundsDone,
  startedAt,
  elapsedBase,
  onChange,
  onRoundComplete,
}: {
  everySeconds: number
  rounds: number
  roundsDone: number
  startedAt: number | null
  elapsedBase: number
  onChange: (timer: StoredTimer) => void
  onRoundComplete: (roundIndex: number) => void
}) {
  const { t } = useTranslation()
  const [elapsed, setElapsed] = useState(elapsedBase)
  const reportedRef = useRef(roundsDone)
  const onRoundCompleteRef = useRef(onRoundComplete)
  onRoundCompleteRef.current = onRoundComplete
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  const total = rounds * everySeconds

  useEffect(() => {
    if (startedAt === null) {
      return
    }

    const tick = () => {
      const next = Math.min(total, Math.floor((Date.now() - startedAt) / 1000))
      setElapsed(next)

      const finishedRounds = Math.floor(next / everySeconds)
      while (reportedRef.current < finishedRounds) {
        onRoundCompleteRef.current(reportedRef.current)
        reportedRef.current += 1
      }

      if (next >= total) {
        onChangeRef.current({ startedAt: null, elapsed: total })
      }
    }
    tick()
    const interval = window.setInterval(tick, 250)
    return () => window.clearInterval(interval)
  }, [startedAt, everySeconds, total])

  const currentRound = Math.min(rounds, Math.floor(elapsed / everySeconds) + 1)
  const roundRemaining = elapsed >= total ? 0 : everySeconds - (elapsed % everySeconds)

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-3">
      <div>
        <p className="text-xs font-medium text-ink-muted">
          {t('workout.round')} {currentRound} / {rounds}
        </p>
        <p className="font-mono text-2xl font-semibold tabular-nums">
          {formatDuration(roundRemaining)}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {startedAt === null ? (
          <button
            type="button"
            onClick={() => {
              primeSounds()
              onChange({ startedAt: Date.now() - elapsed * 1000, elapsed })
            }}
            aria-label={`${t('workout.emom')} · ${t('workout.startTimer')}`}
            className={secondaryButton}
          >
            {t('workout.startTimer')}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onChange({ startedAt: null, elapsed })}
            aria-label={`${t('workout.emom')} · ${t('workout.pauseTimer')}`}
            className={secondaryButton}
          >
            {t('workout.pauseTimer')}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setElapsed(0)
            onChange({ startedAt: null, elapsed: 0 })
          }}
          aria-label={`${t('workout.emom')} · ${t('workout.resetTimer')}`}
          className={secondaryButton}
        >
          {t('workout.resetTimer')}
        </button>
      </div>
    </div>
  )
}

function ExerciseDetails({
  exerciseName,
  catalogId,
  description,
}: {
  exerciseName: string
  catalogId: string | null
  description: string
}) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)
  const id = useId()
  const breakpoint = useBreakpoint()
  // Small screens hide details by default because there is no room; expanding
  // shows them. Larger screens show them by default.
  const hasRoomForDetails = breakpoint !== 'mobile'
  const shown = expanded || hasRoomForDetails

  if (!catalogId && !description) {
    return null
  }

  return (
    <div className="mt-1">
      {shown && catalogId ? (
        <ExerciseFigure catalogId={catalogId} label={exerciseName} className="h-32 w-full sm:h-40" />
      ) : null}
      {description ? (
        <p id={id} className={`text-sm text-ink-muted ${shown ? 'block' : 'hidden'}`}>
          {description}
        </p>
      ) : null}
      {hasRoomForDetails ? null : (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-controls={description ? id : undefined}
          className="mt-1 text-xs font-semibold text-accent underline-offset-4 hover:underline"
        >
          {expanded ? t('workout.hideDetails') : t('workout.showDetails')}
        </button>
      )}
    </div>
  )
}

function LastPerformanceHint({ performance }: { performance: LastPerformance | null }) {
  const { t } = useTranslation()
  const unit = useWeightUnit()

  if (!performance) {
    return null
  }

  const shown = performance.sets.slice(0, 4)

  return (
    <p className="mt-1 text-xs text-ink-muted">
      <span className="font-medium">{t('workout.lastTime')}:</span>{' '}
      {shown.map((item, index) => (
        <span key={`${item.roundIndex}-${item.setIndex}`}>
          {index > 0 ? ' · ' : ''}
          {formatMetricValue(item.target.metric, item.actual.value)}
          {item.actual.weightKg !== null
            ? ` × ${toDisplayWeight(item.actual.weightKg, unit)} ${unit}`
            : ''}
        </span>
      ))}
      {performance.sets.length > shown.length ? ` +${performance.sets.length - shown.length}` : ''}
    </p>
  )
}

function ExerciseSummaryList({
  exercises,
  sessions,
}: {
  exercises: Exercise[]
  sessions: WorkoutSession[]
}) {
  const unit = useWeightUnit()

  return (
    <ul className="mt-3 flex flex-col gap-1">
      {exercises.map((exercise) => (
        <li
          key={exercise.id}
          className="rounded-lg border border-line bg-surface px-3 py-2 text-sm"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium">{exercise.name}</span>
            <span className="text-xs text-ink-muted">
              {formatMetricValue(exercise.target.metric, exercise.target.value)}
              {exercise.target.weightKg !== null
                ? ` · ${toDisplayWeight(exercise.target.weightKg, unit)} ${unit}`
                : ''}
            </span>
          </div>
          <ExerciseDetails
            exerciseName={exercise.name}
            catalogId={exercise.catalogId}
            description={exercise.description}
          />
          <LastPerformanceHint performance={lastPerformedSets(sessions, exercise.name)} />
        </li>
      ))}
    </ul>
  )
}

function BlockCount({ done, total, show }: { done: number; total: number; show: boolean }) {
  if (!show) {
    return null
  }

  return (
    <span className="text-sm text-ink-muted tabular-nums">
      {done} / {total}
    </span>
  )
}

function RoundsList({
  rounds,
  exercises,
  entries,
  restAfterExercise,
  onToggle,
  onUpdate,
}: {
  rounds: number
  exercises: Exercise[]
  entries: Record<string, SetEntry[]>
  restAfterExercise: (exerciseIndex: number, roundIndex: number) => number
  onToggle: (exercise: Exercise, roundIndex: number, restSeconds: number) => void
  onUpdate: (
    exerciseId: string,
    roundIndex: number,
    patch: Partial<Pick<SetEntry, 'value' | 'weightKg'>>,
  ) => void
}) {
  const { t } = useTranslation()

  return (
    <ol className="mt-3 flex flex-col gap-3">
      {Array.from({ length: rounds }, (_, roundIndex) => (
        <li key={roundIndex}>
          <div className="rounded-xl border border-line p-3">
            <p className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
              {t('workout.round')} {roundIndex + 1}
            </p>

            <ul className="mt-2 flex flex-col gap-2">
              {exercises.map((exercise, exerciseIndex) => {
                const entry = entries[exercise.id]?.[roundIndex]
                if (!entry) {
                  return null
                }

                return (
                  <li key={exercise.id}>
                    <SetCard
                      title={exercise.name}
                      name={exercise.name}
                      metric={exercise.target.metric}
                      entry={entry}
                      contextLabel={`${t('workout.round')} ${roundIndex + 1}`}
                      onToggle={() =>
                        onToggle(exercise, roundIndex, restAfterExercise(exerciseIndex, roundIndex))
                      }
                      onChange={(patch) => onUpdate(exercise.id, roundIndex, patch)}
                    />
                  </li>
                )
              })}
            </ul>
          </div>
        </li>
      ))}
    </ol>
  )
}

function RoundCountdown({
  seconds,
  endsAt,
  onStart,
  onComplete,
}: {
  seconds: number
  endsAt: number | null
  onStart: (endsAt: number) => void
  onComplete: () => void
}) {
  const [remaining, setRemaining] = useState(seconds)
  const endsAtRef = useRef(endsAt ?? Date.now() + seconds * 1000)
  const onStartRef = useRef(onStart)
  const onCompleteRef = useRef(onComplete)
  onStartRef.current = onStart
  onCompleteRef.current = onComplete

  useEffect(() => {
    if (endsAt === null) {
      onStartRef.current(endsAtRef.current)
    }
  }, [endsAt])

  useEffect(() => {
    let done = false

    const tick = () => {
      if (done) {
        return
      }

      const next = Math.max(0, Math.ceil((endsAtRef.current - Date.now()) / 1000))
      setRemaining(next)

      if (next === 0) {
        done = true
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(200)
        }
        playCue('done')
        onCompleteRef.current()
      }
    }

    tick()
    const interval = window.setInterval(tick, 250)
    return () => window.clearInterval(interval)
  }, [])

  return (
    <div className="rounded-xl border border-accent/40 bg-accent-soft px-3 py-2">
      <p className="font-mono text-2xl font-semibold tabular-nums">{formatDuration(remaining)}</p>
    </div>
  )
}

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

export function WorkoutPage() {
  const { t } = useTranslation()
  const { routineId } = useParams()
  const navigate = useNavigate()
  const { getRoutine } = useRoutines()

  const routine = routineId ? getRoutine(routineId) : undefined
  const unit = useWeightUnit()

  const [initial] = useState(() => (routine ? loadActiveWorkout(routine) : null))
  const [startedAt] = useState(() => initial?.startedAt ?? Date.now())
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
    return saved && saved.endsAt > Date.now() ? saved : null
  })
  const [blockTimers, setBlockTimers] = useState<Record<string, StoredTimer>>(
    () => initial?.blockTimers ?? {},
  )
  const [session, setSession] = useState<WorkoutSession | null>(null)
  const [pastSessions] = useState(loadSessions)
  const [showRoutine, setShowRoutine] = useState(false)

  const finished = session !== null
  const totalSets = useMemo(() => (routine ? routineTotalSets(routine) : 0), [routine])
  const doneSets = useMemo(() => {
    if (!routine) {
      return 0
    }

    return routine.blocks.reduce((sum, block) => {
      if (block.kind === 'amrap') {
        return sum
      }

      const done = blockEntryKeys(block).reduce(
        (count, key) => count + (entries[key]?.filter((entry) => entry.done).length ?? 0),
        0,
      )

      return sum + (block.kind === 'emom' ? done * block.exercises.length : done)
    }, 0)
  }, [routine, entries])

  useEffect(() => {
    if (finished) {
      return
    }

    const interval = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(interval)
  }, [finished])

  useEffect(() => {
    if (restEndsAt === null) {
      return
    }

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000))
      setRestRemaining(remaining)
      if (remaining === 0) {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(200)
        }
        playCue('done')
        setRestEndsAt(null)
      }
    }

    tick()
    const interval = window.setInterval(tick, 250)
    return () => window.clearInterval(interval)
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
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(200)
        }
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
      blockTimers,
    })
  }, [routine, startedAt, entries, restEndsAt, workEndsAt, roundTimer, blockTimers, session])

  if (!routine) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-2xl font-semibold">{t('workout.notFound')}</h1>
        <p className="max-w-md text-ink-muted">{t('workout.notFoundBody')}</p>
        <Link to="/" className={primaryButton}>
          {t('workout.backToRoutines')}
        </Link>
      </div>
    )
  }

  if (routine.blocks.length === 0 || routine.blocks.every(blockIsEmpty)) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-2xl font-semibold">{t('workout.emptyTitle')}</h1>
        <p className="max-w-md text-ink-muted">{t('workout.emptyBody')}</p>
        <Link to={`/routines/${routine.id}/edit`} className={primaryButton}>
          {t('workout.editRoutine')}
        </Link>
      </div>
    )
  }

  function toggleEntry(key: string, index: number, restAfterSeconds: number) {
    const willBeDone = !entries[key]?.[index]?.done

    setEntries((previous) => ({
      ...previous,
      [key]: (previous[key] ?? []).map((entry, entryIndex) =>
        entryIndex === index
          ? { ...entry, done: !entry.done, completedAt: entry.done ? null : Date.now() }
          : entry,
      ),
    }))

    if (willBeDone && restEndsAt === null) {
      const remainingAfter = totalSets - (doneSets + 1)
      if (remainingAfter > 0 && restAfterSeconds > 0) {
        setRestEndsAt(Date.now() + restAfterSeconds * 1000)
      }
    }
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

  function adjustRest(deltaSeconds: number) {
    setRestEndsAt((previous) => {
      if (previous === null) {
        return null
      }

      const next = previous + deltaSeconds * 1000
      return next > Date.now() ? next : null
    })
  }

  function updateBlockTimer(blockId: string, timer: StoredTimer) {
    setBlockTimers((previous) => ({ ...previous, [blockId]: timer }))
  }

  function completeEmomRound(blockId: string, roundIndex: number) {
    setEntries((previous) => ({
      ...previous,
      [blockId]: (previous[blockId] ?? []).map((entry, index) =>
        index === roundIndex && !entry.done
          ? { ...entry, done: true, completedAt: Date.now() }
          : entry,
      ),
    }))
  }

  function completeRound(block: CircuitBlock, roundIndex: number) {
    setEntries((previous) => {
      const next = { ...previous }

      for (const exercise of block.exercises) {
        next[exercise.id] = (previous[exercise.id] ?? []).map((entry, index) =>
          index === roundIndex
            ? { ...entry, done: true, completedAt: entry.completedAt ?? Date.now() }
            : entry,
        )
      }

      return next
    })

    if (block.restBetweenRoundsSeconds > 0) {
      setRestEndsAt(Date.now() + block.restBetweenRoundsSeconds * 1000)
    }
  }

  function startWorkTimer(step: WorkoutStep) {
    primeSounds()
    setWorkRemaining(step.targetValue)
    setWorkEndsAt(Date.now() + step.targetValue * 1000)
  }

  function completeStep(step: WorkoutStep) {
    primeSounds()
    setWorkEndsAt(null)
    toggleEntry(step.key, step.index, step.restAfterSeconds)
  }

  function buildSteps(activeRoutine: Routine): WorkoutStep[] {
    const steps: WorkoutStep[] = []

    for (const block of activeRoutine.blocks) {
      switch (block.kind) {
        case 'sets':
          for (let setIndex = 0; setIndex < block.sets; setIndex += 1) {
            steps.push({
              key: block.exercise.id,
              index: setIndex,
              label: `${block.exercise.name} · ${t('workout.set')} ${setIndex + 1}`,
              metric: block.exercise.target.metric,
              targetValue: block.exercise.target.value,
              weightKg: block.exercise.target.weightKg,
              restAfterSeconds: block.restSeconds,
              timerCapable: block.exercise.target.metric === 'time',
            })
          }
          break
        case 'circuit':
          for (let roundIndex = 0; roundIndex < block.rounds; roundIndex += 1) {
            block.exercises.forEach((exercise, exerciseIndex) => {
              steps.push({
                key: exercise.id,
                index: roundIndex,
                label: `${exercise.name} · ${t('workout.round')} ${roundIndex + 1}`,
                metric: exercise.target.metric,
                targetValue: exercise.target.value,
                weightKg: exercise.target.weightKg,
                restAfterSeconds:
                  block.roundDurationSeconds !== null
                    ? 0
                    : exerciseIndex === block.exercises.length - 1
                      ? block.restBetweenRoundsSeconds
                      : block.restBetweenExercisesSeconds,
                timerCapable: exercise.target.metric === 'time',
              })
            })
          }
          break
        case 'interval':
          for (let roundIndex = 0; roundIndex < block.rounds; roundIndex += 1) {
            steps.push({
              key: block.id,
              index: roundIndex,
              label: `${block.name} · ${t('workout.round')} ${roundIndex + 1}`,
              metric: block.work.metric,
              targetValue: block.work.value,
              weightKg: null,
              restAfterSeconds: block.restSeconds,
              timerCapable: false,
            })
          }
          break
        case 'emom':
          for (let roundIndex = 0; roundIndex < block.rounds; roundIndex += 1) {
            steps.push({
              key: block.id,
              index: roundIndex,
              label: `${t('workout.emom')} · ${t('workout.round')} ${roundIndex + 1}`,
              metric: 'time',
              targetValue: block.everySeconds,
              weightKg: null,
              restAfterSeconds: 0,
              timerCapable: false,
              autoComplete: true,
            })
          }
          break
        case 'ladder':
          block.scheme.forEach((reps, roundIndex) => {
            block.exercises.forEach((exercise) => {
              steps.push({
                key: exercise.id,
                index: roundIndex,
                label: `${exercise.name} · ${t('workout.round')} ${roundIndex + 1}`,
                metric: exercise.target.metric,
                targetValue: reps,
                weightKg: exercise.target.weightKg,
                restAfterSeconds: 0,
                timerCapable: exercise.target.metric === 'time',
              })
            })
          })
          break
        case 'forTime':
          for (let roundIndex = 0; roundIndex < block.rounds; roundIndex += 1) {
            block.exercises.forEach((exercise) => {
              steps.push({
                key: exercise.id,
                index: roundIndex,
                label: `${exercise.name} · ${t('workout.round')} ${roundIndex + 1}`,
                metric: exercise.target.metric,
                targetValue: exercise.target.value,
                weightKg: exercise.target.weightKg,
                restAfterSeconds: 0,
                timerCapable: exercise.target.metric === 'time',
              })
            })
          }
          break
        case 'amrap':
          break
      }
    }

    return steps
  }

  function addRound(key: string) {
    setEntries((previous) => ({
      ...previous,
      [key]: [
        ...(previous[key] ?? []),
        { value: null, weightKg: null, done: true, completedAt: Date.now() },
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
    const finishedAt = Date.now()
    const items: PerformedItem[] = []

    for (const block of activeRoutine.blocks) {
      if (block.kind === 'interval') {
        ;(entries[block.id] ?? []).forEach((entry, index) => {
          if (!entry.done) {
            return
          }

          items.push({
            blockId: block.id,
            exerciseName: block.name,
            roundIndex: index,
            setIndex: 0,
            target: { metric: block.work.metric, value: block.work.value, weightKg: null },
            actual: { value: entry.value, weightKg: null },
            completedAt: new Date(entry.completedAt ?? finishedAt).toISOString(),
          })
        })

        continue
      }

      if (block.kind === 'amrap' || block.kind === 'emom') {
        ;(entries[block.id] ?? []).forEach((entry, index) => {
          if (!entry.done) {
            return
          }

          for (const exercise of block.exercises) {
            items.push({
              blockId: block.id,
              exerciseName: exercise.name,
              roundIndex: index,
              setIndex: 0,
              target: exercise.target,
              actual: { value: exercise.target.value, weightKg: exercise.target.weightKg },
              completedAt: new Date(entry.completedAt ?? finishedAt).toISOString(),
            })
          }
        })

        continue
      }

      if (block.kind === 'ladder') {
        for (const exercise of block.exercises) {
          ;(entries[exercise.id] ?? []).forEach((entry, index) => {
            if (!entry.done) {
              return
            }

            items.push({
              blockId: block.id,
              exerciseName: exercise.name,
              roundIndex: index,
              setIndex: index,
              target: {
                ...exercise.target,
                value: block.scheme[index] ?? exercise.target.value,
              },
              actual: { value: entry.value, weightKg: entry.weightKg },
              completedAt: new Date(entry.completedAt ?? finishedAt).toISOString(),
            })
          })
        }

        continue
      }

      for (const exercise of blockExercises(block)) {
        const blockEntries = entries[exercise.id] ?? []

        blockEntries.forEach((entry, index) => {
          if (!entry.done) {
            return
          }

          items.push({
            blockId: block.id,
            exerciseName: exercise.name,
            roundIndex: block.kind === 'circuit' || block.kind === 'forTime' ? index : 0,
            setIndex: index,
            target: exercise.target,
            actual: { value: entry.value, weightKg: entry.weightKg },
            completedAt: new Date(entry.completedAt ?? finishedAt).toISOString(),
          })
        })
      }
    }

    const record: WorkoutSession = {
      id: createId(),
      routineId: activeRoutine.id,
      routineName: activeRoutine.name,
      startedAt: new Date(startedAt).toISOString(),
      finishedAt: new Date(finishedAt).toISOString(),
      durationSeconds: Math.round((finishedAt - startedAt) / 1000),
      prescription: activeRoutine.blocks,
      items,
    }

    appendSession(record)
    clearActiveWorkout()
    setRestEndsAt(null)
    setSession(record)
  }

  if (session) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 text-center">
        <span
          className="flex size-16 items-center justify-center rounded-full bg-accent-soft text-3xl font-semibold text-accent"
          aria-hidden="true"
        >
          ✓
        </span>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {t('workout.completeTitle')}
          </h1>
          <p className="mt-2 text-ink-muted">{t('workout.completeBody')}</p>
        </div>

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

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link to="/" className={primaryButton}>
            {t('workout.backToRoutines')}
          </Link>
          <Link to="/history" className={secondaryButton}>
            {t('workout.viewActivity')}
          </Link>
        </div>
      </div>
    )
  }

  const progress = totalSets === 0 ? 0 : Math.round((doneSets / totalSets) * 100)
  const steps = buildSteps(routine)
  const currentStep = steps.find((step) => !entries[step.key]?.[step.index]?.done)
  const nextStep = currentStep
    ? steps
        .slice(steps.indexOf(currentStep) + 1)
        .find((step) => !entries[step.key]?.[step.index]?.done)
    : undefined
  const hasAmrap = routine.blocks.some((block) => block.kind === 'amrap')
  const showBlockCount = routine.blocks.length > 1
  const timedRound = (() => {
    if (!currentStep) {
      return null
    }

    for (const block of routine.blocks) {
      if (block.kind !== 'circuit' || block.roundDurationSeconds === null) {
        continue
      }
      if (block.exercises.some((exercise) => exercise.id === currentStep.key)) {
        return { block, roundIndex: currentStep.index }
      }
    }

    return null
  })()
  const currentExercise = currentStep
    ? routine.blocks
        .flatMap((block) => blockExercises(block))
        .find((exercise) => exercise.id === currentStep.key)
    : undefined

  return (
    <div className="flex flex-col gap-8 pb-40 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-10">
      <header className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{routine.name}</h1>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium text-ink-muted">{t('workout.elapsed')}</p>
            <p className="font-mono text-2xl font-semibold tabular-nums">
              {formatDuration(Math.floor((now - startedAt) / 1000))}
            </p>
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

      <section
        aria-labelledby="focus-heading"
        className="flex flex-col gap-2 rounded-2xl border border-line bg-surface-raised p-4 sm:p-5 lg:col-start-2 lg:row-start-2"
      >
        <p
          id="focus-heading"
          className="text-[11px] font-medium tracking-wide text-ink-muted uppercase"
        >
          {t('workout.now')}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p aria-live="polite" className="text-lg font-semibold tracking-tight">
            {timedRound
              ? `${t('workout.round')} ${timedRound.roundIndex + 1} / ${timedRound.block.rounds}`
              : (currentStep?.label ?? (hasAmrap ? t('workout.amrap') : t('workout.allDone')))}
          </p>
          <div className="flex items-center gap-2">
            {workEndsAt !== null ? (
              <>
                <span className="font-mono text-2xl font-semibold tabular-nums">
                  {formatDuration(workRemaining)}
                </span>
                <button type="button" onClick={() => setWorkEndsAt(null)} className={compactButton}>
                  {t('workout.stopTimer')}
                </button>
              </>
            ) : currentStep?.timerCapable && !timedRound ? (
              <button
                type="button"
                onClick={() => startWorkTimer(currentStep)}
                className={compactButton}
              >
                {t('workout.startTimer')} {formatDuration(currentStep.targetValue)}
              </button>
            ) : null}
            {currentStep && !timedRound && !currentStep.autoComplete ? (
              <button
                type="button"
                onClick={() => completeStep(currentStep)}
                className={compactPrimaryButton}
              >
                {t('workout.markDone')}
              </button>
            ) : null}
          </div>
        </div>
        {timedRound && restEndsAt === null ? (
          <RoundCountdown
            key={`${timedRound.block.id}-${timedRound.roundIndex}`}
            seconds={timedRound.block.roundDurationSeconds ?? 0}
            endsAt={
              roundTimer &&
              roundTimer.blockId === timedRound.block.id &&
              roundTimer.roundIndex === timedRound.roundIndex
                ? roundTimer.endsAt
                : null
            }
            onStart={(endsAt) =>
              setRoundTimer({
                blockId: timedRound.block.id,
                roundIndex: timedRound.roundIndex,
                endsAt,
              })
            }
            onComplete={() => {
              setRoundTimer(null)
              completeRound(timedRound.block, timedRound.roundIndex)
            }}
          />
        ) : null}
        {timedRound ? (
          <ul className="flex flex-col gap-3 text-sm">
            {timedRound.block.exercises.map((exercise) => (
              <li key={exercise.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-medium">{exercise.name}</span>
                  <span className="text-ink-muted">
                    {formatMetricValue(exercise.target.metric, exercise.target.value)}
                    {exercise.target.weightKg !== null
                      ? ` · ${toDisplayWeight(exercise.target.weightKg, unit)} ${unit}`
                      : ''}
                  </span>
                </div>
                <ExerciseDetails
                  exerciseName={exercise.name}
                  catalogId={exercise.catalogId}
                  description={exercise.description}
                />
              </li>
            ))}
          </ul>
        ) : currentStep ? (
          <>
            <p className="text-xs text-ink-muted">
              {formatMetricValue(currentStep.metric, currentStep.targetValue)}
              {currentStep.weightKg !== null
                ? ` · ${toDisplayWeight(currentStep.weightKg, unit)} ${unit}`
                : ''}
            </p>
            {currentExercise ? (
              <ExerciseDetails
                exerciseName={currentExercise.name}
                catalogId={currentExercise.catalogId}
                description={currentExercise.description}
              />
            ) : null}
          </>
        ) : null}
      </section>

      <div className="flex flex-col gap-3 lg:col-start-1 lg:row-start-1 lg:row-span-3">
        <h2 className="border-b border-line pb-2 text-lg font-semibold tracking-tight">
          <button
            type="button"
            onClick={() => setShowRoutine((value) => !value)}
            aria-expanded={showRoutine}
            aria-controls="routine-blocks"
            className="flex min-h-11 w-full items-center justify-between gap-3 text-left transition-colors hover:text-accent"
          >
            {showRoutine ? t('workout.hideRoutine') : t('workout.showRoutine')}
            <ChevronIcon open={showRoutine} />
          </button>
        </h2>

        <ol id="routine-blocks" className={showRoutine ? 'flex flex-col gap-4' : 'hidden'}>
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
                        {block.exercise.name}
                      </h2>
                      <span className="text-sm text-ink-muted tabular-nums">
                        {blockDone} / {blockTotal}
                      </span>
                    </div>

                    <ExerciseDetails
                      exerciseName={block.exercise.name}
                      catalogId={block.exercise.catalogId}
                      description={block.exercise.description}
                    />
                    <LastPerformanceHint
                      performance={lastPerformedSets(pastSessions, block.exercise.name)}
                    />

                    <ul className="mt-3 flex flex-col gap-2">
                      {(entries[block.exercise.id] ?? []).map((entry, setIndex) => (
                        <li key={setIndex}>
                          <SetCard
                            title={`${t('workout.set')} ${setIndex + 1}`}
                            name={block.exercise.name}
                            metric={block.exercise.target.metric}
                            entry={entry}
                            contextLabel={`${t('workout.set')} ${setIndex + 1}`}
                            onToggle={() =>
                              toggleEntry(block.exercise.id, setIndex, block.restSeconds)
                            }
                            onChange={(patch) => updateEntry(block.exercise.id, setIndex, patch)}
                          />
                        </li>
                      ))}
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

                    <BlockTimer
                      seconds={block.work.value}
                      countUp={block.work.metric === 'distance'}
                      startedAt={blockTimers[block.id]?.startedAt ?? null}
                      elapsedBase={blockTimers[block.id]?.elapsed ?? 0}
                      onChange={(timer) => updateBlockTimer(block.id, timer)}
                    />

                    <ul className="mt-3 flex flex-col gap-2">
                      {(entries[block.id] ?? []).map((entry, roundIndex) => (
                        <li key={roundIndex}>
                          <SetCard
                            title={`${t('workout.round')} ${roundIndex + 1}`}
                            name={block.name}
                            metric={block.work.metric}
                            entry={entry}
                            contextLabel={`${t('workout.round')} ${roundIndex + 1}`}
                            showWeight={false}
                            onToggle={() => toggleEntry(block.id, roundIndex, block.restSeconds)}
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

              return (
                <li key={block.id}>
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
                        {timeUp ? t('workout.timeUp') : null} {t('workout.roundsDone')}:{' '}
                        {rounds.length}
                      </span>
                    </div>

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

                    <ExerciseSummaryList exercises={block.exercises} sessions={pastSessions} />

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => addRound(block.id)}
                        disabled={timeUp}
                        className={`${primaryButton} disabled:cursor-not-allowed disabled:opacity-40`}
                      >
                        {t('workout.completeRound')}
                      </button>
                      {rounds.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => undoRound(block.id)}
                          disabled={timeUp}
                          className={`${secondaryButton} disabled:cursor-not-allowed disabled:opacity-40`}
                        >
                          {t('workout.undoRound')}
                        </button>
                      ) : null}
                    </div>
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

                    <EmomTimer
                      everySeconds={block.everySeconds}
                      rounds={block.rounds}
                      roundsDone={roundsDone}
                      startedAt={blockTimers[block.id]?.startedAt ?? null}
                      elapsedBase={blockTimers[block.id]?.elapsed ?? 0}
                      onChange={(timer) => updateBlockTimer(block.id, timer)}
                      onRoundComplete={(roundIndex) => completeEmomRound(block.id, roundIndex)}
                    />

                    <ExerciseSummaryList exercises={block.exercises} sessions={pastSessions} />

                    <ul className="mt-3 flex flex-col gap-1">
                      {rounds.map((entry, roundIndex) => (
                        <li
                          key={roundIndex}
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

                    <p className="mt-1 text-sm text-ink-muted">{block.scheme.join(' · ')}</p>

                    <ExerciseSummaryList exercises={block.exercises} sessions={pastSessions} />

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

                    <ExerciseSummaryList exercises={block.exercises} sessions={pastSessions} />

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
                    <BlockCount done={blockDone} total={blockTotal} show={showBlockCount} />
                  </div>

                  <ExerciseSummaryList exercises={block.exercises} sessions={pastSessions} />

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

      <div className="flex flex-wrap items-center gap-3 lg:col-start-2 lg:row-start-3">
        <button type="button" onClick={() => finishWorkout(routine)} className={primaryButton}>
          {t('workout.finish')}
        </button>
        <button
          type="button"
          onClick={() => {
            if (window.confirm(t('workout.discardConfirm'))) {
              clearActiveWorkout()
              navigate('/')
            }
          }}
          className={secondaryButton}
        >
          {t('workout.discard')}
        </button>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface-raised/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-8">
          {restEndsAt !== null ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-ink-muted">{t('workout.rest')}</p>
                <p className="font-mono text-3xl font-semibold tabular-nums">
                  {formatDuration(restRemaining)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => adjustRest(-15)} className={secondaryButton}>
                  −15 s
                </button>
                <button type="button" onClick={() => adjustRest(15)} className={secondaryButton}>
                  +15 s
                </button>
                <button
                  type="button"
                  onClick={() => setRestEndsAt(null)}
                  className={secondaryButton}
                >
                  {t('workout.skipRest')}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3 text-xs text-ink-muted">
              <span className="font-mono text-sm tabular-nums">
                {formatDuration(Math.floor((now - startedAt) / 1000))} · {doneSets}/{totalSets}
              </span>
              <span className="min-w-0 truncate text-right">
                {nextStep ? `${t('workout.next')}: ${nextStep.label}` : t('workout.lastStep')}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
