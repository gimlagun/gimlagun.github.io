import { useTranslation } from 'react-i18next'
import { formatDuration } from '@/lib/format'
import { compactButton, compactPrimaryButton, secondaryButton } from '@/lib/styles'

/** Quick effort rating after a set: three levels stored on the RPE scale. */
const effortOptions = [
  { key: 'easy', rpe: 6 },
  { key: 'solid', rpe: 8 },
  { key: 'max', rpe: 10 },
] as const

/** The bar fixed to the bottom: the running rest, or where the workout stands. */
export function WorkoutBar({
  restEndsAt,
  restRemaining,
  onAdjustRest,
  onSkipRest,
  lastDone,
  lastRpe,
  onRpe,
  elapsedSeconds,
  doneSets,
  totalSets,
  nextLabel,
}: {
  restEndsAt: number | null
  restRemaining: number
  onAdjustRest: (deltaSeconds: number) => void
  onSkipRest: () => void
  lastDone: { key: string; index: number } | null
  lastRpe: number | null
  onRpe: (key: string, index: number, rpe: number) => void
  elapsedSeconds: number
  doneSets: number
  totalSets: number
  nextLabel: string | undefined
}) {
  const { t } = useTranslation()

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface-raised/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-8">
        {restEndsAt !== null ? (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-ink-muted">{t('workout.rest')}</p>
                <p className="font-mono text-3xl font-semibold tabular-nums">
                  {formatDuration(restRemaining)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => onAdjustRest(-15)} className={secondaryButton}>
                  −15 s
                </button>
                <button type="button" onClick={() => onAdjustRest(15)} className={secondaryButton}>
                  +15 s
                </button>
                <button type="button" onClick={onSkipRest} className={secondaryButton}>
                  {t('workout.skipRest')}
                </button>
              </div>
            </div>
            {lastDone ? (
              <div
                role="group"
                aria-label={t('workout.howWasIt')}
                className="flex flex-wrap items-center gap-2"
              >
                <span className="text-xs font-medium text-ink-muted">{t('workout.howWasIt')}</span>
                {effortOptions.map((option) => {
                  const selected = lastRpe === option.rpe

                  return (
                    <button
                      key={option.key}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onRpe(lastDone.key, lastDone.index, option.rpe)}
                      className={selected ? compactPrimaryButton : compactButton}
                    >
                      {t(`workout.effort.${option.key}`)}
                    </button>
                  )
                })}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 text-xs text-ink-muted">
            <span className="font-mono text-sm tabular-nums">
              {formatDuration(elapsedSeconds)} · {doneSets}/{totalSets}
            </span>
            <span className="min-w-0 truncate text-right">
              {nextLabel ? `${t('workout.next')}: ${nextLabel}` : t('workout.lastStep')}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
