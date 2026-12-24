import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDuration } from '@/lib/format'
import type { StoredTimer } from '@/lib/routines'
import { playCountdownTick, playCue, primeSounds } from '@/lib/sounds'
import { secondaryButton } from '@/lib/styles'

/** Counts down from `seconds`, or up with a cue when it reaches them (a time cap). */
export function BlockTimer({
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

  // A stopped clock shows what is stored, which another control may have changed.
  useEffect(() => {
    if (startedAt === null) {
      setElapsed(elapsedBase)
      if (elapsedBase === 0) {
        alertedRef.current = false
      }
    }
  }, [startedAt, elapsedBase])

  useEffect(() => {
    if (startedAt === null) {
      return
    }

    const tick = () => {
      const next = Math.floor((Date.now() - startedAt) / 1000)
      setElapsed(next)
      if (seconds > 0 && !alertedRef.current && next >= seconds) {
        alertedRef.current = true
        playCue('done')
        if (!countUp) {
          onCompleteRef.current?.()
        }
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
        <p className="font-mono text-2xl font-semibold tabular-nums display:text-[5rem]">
          {formatDuration(remaining)}
        </p>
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

export function EmomTimer({
  everySeconds,
  rounds,
  roundsDone,
  startedAt,
  elapsedBase,
  autoStart = false,
  onChange,
  onRoundComplete,
}: {
  everySeconds: number
  rounds: number
  roundsDone: number
  startedAt: number | null
  elapsedBase: number
  /** True when the block follows another one without a tap. */
  autoStart?: boolean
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
    if (autoStart && startedAt === null) {
      onChangeRef.current({ startedAt: Date.now(), elapsed: 0 })
    }
  }, [autoStart, startedAt])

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

  useEffect(() => {
    if (startedAt !== null) {
      playCountdownTick(roundRemaining)
    }
  }, [startedAt, roundRemaining])

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-3">
      <div>
        <p className="text-xs font-medium text-ink-muted">
          {t('workout.round')} {currentRound} / {rounds}
        </p>
        <p className="font-mono text-2xl font-semibold tabular-nums display:text-[5rem]">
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
