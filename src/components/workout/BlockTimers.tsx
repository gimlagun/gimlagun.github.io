import { useTranslation } from 'react-i18next'
import { useNow } from '@/hooks/useNow'
import { formatDuration } from '@/lib/format'
import type { ActiveWorkout } from '@/lib/routines'
import { secondaryButton } from '@/lib/styles'
import { blockSeconds } from '@/lib/workoutClock'

function isRunning(workout: ActiveWorkout, blockId: string): boolean {
  return workout.activity?.kind === 'block' && workout.activity.blockId === blockId
}

/** Counts down from `seconds`, or up (a time cap, a stopwatch). The clock itself is the workout's. */
export function BlockTimer({
  workout,
  blockId,
  seconds = 0,
  countUp = false,
  onStart,
  onReset,
}: {
  workout: ActiveWorkout
  blockId: string
  seconds?: number
  countUp?: boolean
  onStart: () => void
  onReset: () => void
}) {
  const { t } = useTranslation()
  const now = useNow()
  const elapsed = Math.floor(blockSeconds(workout, blockId, now))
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
        {isRunning(workout, blockId) || finished ? null : (
          <button type="button" onClick={onStart} className={secondaryButton}>
            {t('workout.startTimer')}
          </button>
        )}
        <button type="button" onClick={onReset} className={secondaryButton}>
          {t('workout.resetTimer')}
        </button>
      </div>
    </div>
  )
}

export function EmomTimer({
  workout,
  blockId,
  everySeconds,
  rounds,
  onStart,
  onReset,
}: {
  workout: ActiveWorkout
  blockId: string
  everySeconds: number
  rounds: number
  onStart: () => void
  onReset: () => void
}) {
  const { t } = useTranslation()
  const now = useNow()
  const total = rounds * everySeconds
  const elapsed = Math.min(total, Math.floor(blockSeconds(workout, blockId, now)))
  const currentRound = Math.min(rounds, Math.floor(elapsed / everySeconds) + 1)
  const roundRemaining = elapsed >= total ? 0 : everySeconds - (elapsed % everySeconds)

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
        {isRunning(workout, blockId) ? null : (
          <button
            type="button"
            onClick={onStart}
            aria-label={`${t('workout.emom')} · ${t('workout.startTimer')}`}
            className={secondaryButton}
          >
            {t('workout.startTimer')}
          </button>
        )}
        <button
          type="button"
          onClick={onReset}
          aria-label={`${t('workout.emom')} · ${t('workout.resetTimer')}`}
          className={secondaryButton}
        >
          {t('workout.resetTimer')}
        </button>
      </div>
    </div>
  )
}
