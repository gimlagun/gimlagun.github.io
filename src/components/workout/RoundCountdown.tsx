import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDuration } from '@/lib/format'
import { playCue, primeSounds } from '@/lib/sounds'
import { compactButton, compactPrimaryButton } from '@/lib/styles'

/** Clock of one timed round: idle (null), running until `endsAt`, or paused with `pausedMs` left. */
export type RoundClock = { endsAt: number; pausedMs?: number }

export function RoundCountdown({
  seconds,
  clock,
  autoStart,
  onClockChange,
  onComplete,
}: {
  seconds: number
  clock: RoundClock | null
  /** True when the round follows one that already ran, so it needs no tap to begin. */
  autoStart: boolean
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

  function run(remainingMs: number) {
    primeSounds()
    setNow(Date.now())
    onClockChange({ endsAt: Date.now() + remainingMs })
  }

  const remainingMs = pausedMs ?? (endsAt === null ? seconds * 1000 : Math.max(0, endsAt - now))

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/40 bg-accent-soft px-3 py-2">
      <p className="font-mono text-2xl font-semibold tabular-nums display:text-[5rem]">
        {formatDuration(Math.ceil(remainingMs / 1000))}
      </p>
      <div className="flex items-center gap-2">
        {endsAt === null ? (
          <button
            type="button"
            onClick={() => run(remainingMs)}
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
  )
}
