import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { defaultRoutineEstimatedMinutes } from '@/data/defaultRoutines'
import { localizedText } from '@/data/exercises'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { useStartLibraryRoutine } from '@/hooks/useStartLibraryRoutine'
import { useToday } from '@/hooks/useToday'
import { formatEstimate } from '@/lib/format'
import { secondaryButton } from '@/lib/styles'
import { suggestedRoutines, suggestionPreferences } from '@/lib/suggestions'

/** Library routines for whoever fancies something other than the planned or next workout. */
export function SuggestedRoutines() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { currentPlan } = usePlans()
  const { routines, getRoutine } = useRoutines()
  const start = useStartLibraryRoutine()
  const today = useToday()

  const options = useMemo(() => suggestionPreferences(currentPlan), [currentPlan])
  const planned = (currentPlan?.routineIds ?? []).map(getRoutine)
  const excludeIds = new Set(
    [...routines, ...planned].flatMap((routine) => routine?.libraryRoutineId ?? []),
  )
  const suggestions = suggestedRoutines({ options, excludeIds, today })

  if (suggestions.length === 0) {
    return null
  }

  return (
    <section aria-labelledby="suggestions-heading" className="flex flex-col gap-4">
      <h2 id="suggestions-heading" className="text-heading font-semibold tracking-tight">
        {t('home.suggestionsTitle')}
      </h2>
      <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface-raised">
        {suggestions.map((routine) => {
          const name = localizedText(routine.name, language)
          return (
            <li key={routine.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <h3 className="font-medium">
                  <Link
                    to={`/library/${routine.id}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {name}
                  </Link>
                </h3>
                <p className="text-reading max-sm:hidden">
                  {localizedText(routine.purpose, language)}
                </p>
                <p className="text-detail">
                  {t(`library.categories.${routine.category}`)}
                  {' · '}
                  {formatEstimate(defaultRoutineEstimatedMinutes(routine) * 60)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => start(routine.id)}
                aria-label={t('home.startRoutine', { routine: name })}
                className={`${secondaryButton} shrink-0`}
              >
                {t('routines.start')}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
