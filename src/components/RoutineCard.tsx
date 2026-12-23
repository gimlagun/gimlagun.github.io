import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { Routine } from '@/lib/routines'
import { dangerButton, primaryButton, secondaryButton } from '@/lib/styles'
import { RoutineStats } from './RoutineStats'

export function RoutineCard({ routine, onDelete }: { routine: Routine; onDelete: () => void }) {
  const { t } = useTranslation()

  return (
    <article className="flex h-full flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold tracking-tight">
          <Link to={`/routines/${routine.id}`} className="underline-offset-4 hover:underline">
            {routine.name}
          </Link>
        </h2>
        {routine.description ? (
          <p className="text-sm text-ink-muted">{routine.description}</p>
        ) : null}
        <RoutineStats routine={routine} className="mt-1" />
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-2">
        <Link to={`/workout/${routine.id}`} className={primaryButton}>
          {t('routines.start')}
        </Link>
        <Link to={`/routines/${routine.id}/edit`} className={secondaryButton}>
          {t('routines.edit')}
        </Link>
        <button type="button" onClick={onDelete} className={`${dangerButton} ml-auto`}>
          {t('routines.delete')}
        </button>
      </div>
    </article>
  )
}
