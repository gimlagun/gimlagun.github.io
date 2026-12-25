import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { formatDuration } from '@/lib/format'
import { stageButton } from '@/lib/styles'

const icon = {
  'aria-hidden': true,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  className: 'size-6 shrink-0 display:size-8',
} as const

/** The top of the workout screen: the way out, how far the session is, and the full routine. */
export function WorkoutHeader({
  name,
  doneSets,
  totalSets,
  progress,
  elapsedSeconds,
  showRoutine,
  onToggleRoutine,
  awaySets,
  onUndoAway,
}: {
  name: string
  doneSets: number
  totalSets: number
  /** Share of the workout done, in percent. */
  progress: number
  elapsedSeconds: number
  showRoutine: boolean
  onToggleRoutine: () => void
  /** Sets the clock logged while nobody was looking. */
  awaySets: number
  onUndoAway: () => void
}) {
  const { t } = useTranslation()
  const progressText = t('workout.progress', { done: doneSets, total: totalSets })

  return (
    <header className="shrink-0">
      <div className="flex items-center gap-2 px-2 display:gap-6 display:px-6 display:py-2">
        <Link
          to="/routines"
          aria-label={t('workout.backToRoutines')}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-surface-raised"
        >
          <svg {...icon}>
            <path d="m14 6-6 6 6 6" />
          </svg>
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-base font-semibold tracking-tight display:text-3xl">
          {name}
        </h1>
        {totalSets > 0 ? (
          <p className="shrink-0 text-xs text-ink-muted tabular-nums sm:text-sm display:text-2xl">
            {progressText}
          </p>
        ) : null}
        <p className="shrink-0 font-mono text-base font-semibold tabular-nums display:text-3xl">
          <span className="sr-only">{t('workout.elapsed')} </span>
          <span>{formatDuration(elapsedSeconds)}</span>
        </p>
        <button
          type="button"
          onClick={onToggleRoutine}
          aria-expanded={showRoutine}
          aria-controls="full-routine"
          aria-label={showRoutine ? t('workout.hideRoutine') : t('workout.showRoutine')}
          className={`inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-xl px-2 text-sm font-semibold transition-colors display:text-2xl ${
            showRoutine ? 'bg-accent-soft text-accent' : 'hover:bg-surface-raised'
          }`}
        >
          <svg {...icon}>
            <path
              d={
                showRoutine
                  ? 'M6 6l12 12M18 6 6 18'
                  : 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01'
              }
            />
          </svg>
          <span className="hidden md:inline">{t('workout.fullRoutine')}</span>
        </button>
      </div>
      <div
        role="progressbar"
        aria-label={progressText}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="h-1 bg-line display:h-2"
      >
        <div
          className="h-full bg-accent transition-[width] duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
      {awaySets > 0 ? (
        <div className="flex items-center justify-between gap-3 bg-accent-soft px-4 py-1">
          <p className="text-sm font-medium display:text-xl">
            {t('workout.loggedAway', { n: awaySets })}
          </p>
          <button
            type="button"
            onClick={onUndoAway}
            aria-label={`${t('workout.loggedAway', { n: awaySets })} · ${t('workout.undoSet')}`}
            className={stageButton}
          >
            {t('workout.undoSet')}
          </button>
        </div>
      ) : null}
    </header>
  )
}
