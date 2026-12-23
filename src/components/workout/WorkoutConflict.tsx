import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { dangerButton, primaryButton, secondaryButton } from '@/lib/styles'

/** Asks what to do with a running workout before another routine can take its place. */
export function WorkoutConflict({
  runningId,
  runningName,
  doneSets,
  nextName,
  error,
  onFinish,
  onDiscard,
}: {
  runningId: string
  runningName: string
  doneSets: number
  nextName: string
  error: string | null
  /** Omitted when nothing is logged yet, since there is nothing to save. */
  onFinish?: () => void
  onDiscard: () => void
}) {
  const { t } = useTranslation()

  return (
    <section className="mx-auto flex min-h-[50vh] w-full max-w-md flex-col justify-center gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          {t('workout.conflictTitle', { name: runningName })}
        </h1>
        <p className="text-sm text-ink-muted">
          {t('routines.sessionSetsDone', { done: doneSets })}
        </p>
        <p className="text-sm text-ink-muted">{t('workout.conflictBody', { name: nextName })}</p>
      </div>
      {error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}
      <div className="flex flex-col gap-3">
        <Link to={`/workout/${runningId}`} className={primaryButton}>
          {t('workout.conflictResume', { name: runningName })}
        </Link>
        {onFinish ? (
          <button type="button" onClick={onFinish} className={secondaryButton}>
            {t('workout.conflictFinish', { name: runningName })}
          </button>
        ) : null}
        <button type="button" onClick={onDiscard} className={dangerButton}>
          {t('workout.conflictDiscard', { name: runningName })}
        </button>
      </div>
    </section>
  )
}
