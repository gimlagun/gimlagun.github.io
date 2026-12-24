import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { exerciseName } from '@/lib/exerciseRef'
import { formatDuration } from '@/lib/format'
import { formatMetricValue } from '@/lib/metrics'
import { phaseAt, type RoundPhase } from '@/lib/roundPhases'
import { playCountdownTick, playCue, primeSounds } from '@/lib/sounds'
import { compactButton, compactPrimaryButton } from '@/lib/styles'

/** Clock of one timed round: idle (null), running until `endsAt`, or paused with `pausedMs` left. */
export type RoundClock = { endsAt: number; pausedMs?: number }

/** The exercise to do right now inside a round, or the next one while changing over. */
function PhaseCall({ phases, elapsedSeconds }: { phases: RoundPhase[]; elapsedSeconds: number }) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { index, working, changesAt } = phaseAt(phases, elapsedSeconds)
  const phase = working ? phases[index] : phases[index + 1]

  const label = ({ exercise, side }: RoundPhase) =>
    `${exerciseName(exercise.ref, language)}${side ? ` · ${t(`workout.sides.${side}`)}` : ''}`

  if (!phase || changesAt === null) {
    return (
      <p aria-live="polite" className="text-xl font-semibold display:text-[4rem]">
        {t('workout.rest')}
      </p>
    )
  }

  const { exercise } = phase
  const next = working ? phases[index + 1] : undefined

  return (
    <div className="flex items-baseline justify-between gap-3">
      <div className="min-w-0">
        <p
          aria-live="polite"
          className="text-xl font-semibold display:text-[4rem] display:leading-tight"
        >
          {working ? '' : `${t('workout.next')}: `}
          {label(phase)} · {formatMetricValue(exercise.target.metric, exercise.target.value)}
          {exercise.perSide && !phase.side ? ` ${t('routines.perSide')}` : ''}
        </p>
        {next ? (
          <p className="text-sm text-ink-muted display:text-2xl">
            {t('workout.next')}: {label(next)}
          </p>
        ) : null}
      </div>
      <p className="font-mono text-3xl font-semibold tabular-nums display:text-[5rem]">
        {formatDuration(Math.ceil(changesAt - elapsedSeconds))}
      </p>
    </div>
  )
}

export function RoundCountdown({
  seconds,
  phases,
  clock,
  autoStart,
  onStart,
  onClockChange,
  onComplete,
}: {
  seconds: number
  /** Exercises called out by the clock; null when the round runs at the user's pace. */
  phases: RoundPhase[] | null
  clock: RoundClock | null
  /** True when the round follows one that already ran, so it needs no tap to begin. */
  autoStart: boolean
  /** The user started an idle round. */
  onStart: () => void
  onClockChange: (clock: RoundClock) => void
  onComplete: () => void
}) {
  const { t } = useTranslation()
  const [now, setNow] = useState(() => Date.now())
  const onClockChangeRef = useRef(onClockChange)
  const onCompleteRef = useRef(onComplete)
  onClockChangeRef.current = onClockChange
  onCompleteRef.current = onComplete

  const idle = clock === null
  const pausedMs = clock?.pausedMs
  const endsAt = clock !== null && pausedMs === undefined ? clock.endsAt : null

  useEffect(() => {
    if (idle && autoStart) {
      onClockChangeRef.current({ endsAt: Date.now() + seconds * 1000 })
    }
  }, [idle, autoStart, seconds])

  useEffect(() => {
    if (endsAt === null) {
      return
    }

    let done = false

    const tick = () => {
      if (done) {
        return
      }

      const current = Date.now()
      setNow(current)

      if (current >= endsAt) {
        done = true
        playCue('done')
        onCompleteRef.current()
      }
    }

    tick()
    const interval = window.setInterval(tick, 250)
    return () => window.clearInterval(interval)
  }, [endsAt])

  const remainingMs = pausedMs ?? (endsAt === null ? seconds * 1000 : Math.max(0, endsAt - now))
  const elapsedSeconds = Math.max(0, seconds - remainingMs / 1000)
  const position = phases && phaseAt(phases, elapsedSeconds)
  const timedWork =
    position?.working === true && phases?.[position.index]?.exercise.target.metric === 'time'

  // A new exercise or side begins, or a hold is over. Reps end when the user is done, so no cue.
  const positionId = position ? `${position.index}:${position.working}` : null
  const previousPositionRef = useRef(positionId)
  const running = endsAt !== null
  useEffect(() => {
    if (!running || positionId === previousPositionRef.current) {
      return
    }

    previousPositionRef.current = positionId
    if (position?.working) {
      playCue('start')
    } else if (position && phases?.[position.index]?.exercise.target.metric === 'time') {
      playCue('done')
    }
  }, [running, positionId, position, phases])

  // Count down to the next change, except to the estimated end of a set of reps.
  const untilChange =
    position && (!position.working || timedWork) && position.changesAt !== null
      ? Math.ceil(position.changesAt - elapsedSeconds)
      : null
  const secondsLeft =
    untilChange ?? (position?.working ? null : Math.ceil(Math.max(0, remainingMs) / 1000))
  useEffect(() => {
    if (running && secondsLeft !== null) {
      playCountdownTick(secondsLeft)
    }
  }, [running, secondsLeft])

  function run(remainingMs: number) {
    primeSounds()
    setNow(Date.now())
    onClockChange({ endsAt: Date.now() + remainingMs })
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-accent/40 bg-accent-soft px-3 py-2">
      {phases ? <PhaseCall phases={phases} elapsedSeconds={elapsedSeconds} /> : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p
          className={
            phases
              ? 'text-sm text-ink-muted tabular-nums display:text-2xl'
              : 'font-mono text-2xl font-semibold tabular-nums display:text-[5rem]'
          }
        >
          {phases ? `${t('workout.round')}: ` : ''}
          {formatDuration(Math.ceil(remainingMs / 1000))}
        </p>
        <div className="flex items-center gap-2">
          {endsAt === null ? (
            <button
              type="button"
              onClick={() => (idle ? onStart() : run(remainingMs))}
              aria-label={`${t('workout.now')} · ${t('workout.startTimer')}`}
              className={compactPrimaryButton}
            >
              {t('workout.startTimer')}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onClockChange({ endsAt, pausedMs: Math.max(0, endsAt - Date.now()) })}
              aria-label={`${t('workout.now')} · ${t('workout.pauseTimer')}`}
              className={compactButton}
            >
              {t('workout.pauseTimer')}
            </button>
          )}
          {idle ? null : (
            <button type="button" onClick={() => run(seconds * 1000)} className={compactButton}>
              {t('workout.restartRound')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
