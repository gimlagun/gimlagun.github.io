import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { localizedText } from '@/data/exercises'
import {
  createRoutineFromDefault,
  defaultRoutineCategoryIds,
  defaultRoutines,
  type DefaultRoutine,
} from '@/data/defaultRoutines'
import { useRoutines } from '@/hooks/useRoutines'
import { primaryButton, secondaryButton } from '@/lib/styles'

export function LibraryPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { createRoutine } = useRoutines()
  const language = i18n.resolvedLanguage ?? i18n.language

  function addRoutine(routine: DefaultRoutine) {
    createRoutine(createRoutineFromDefault(routine, language))
    navigate('/')
  }

  return (
    <div className="flex flex-col gap-8 pb-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('library.title')}</h1>
        <p className="text-ink-muted">{t('library.subtitle')}</p>
      </header>

      {defaultRoutineCategoryIds.map((category) => {
        const routines = defaultRoutines.filter((routine) => routine.category === category)

        if (routines.length === 0) {
          return null
        }

        return (
          <section
            key={category}
            aria-labelledby={`library-category-${category}`}
            className="flex flex-col gap-4"
          >
            <h2
              id={`library-category-${category}`}
              className="text-xl font-semibold tracking-tight sm:text-2xl"
            >
              {t(`library.categories.${category}`)}
            </h2>
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {routines.map((routine) => (
                <li key={routine.id}>
                  <article className="flex h-full flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
                    <div>
                      <h3 className="text-lg font-semibold tracking-tight">
                        <Link
                          to={`/library/${routine.id}`}
                          className="underline-offset-4 hover:underline"
                        >
                          {localizedText(routine.name, language)}
                        </Link>
                      </h3>
                      <p className="mt-1 text-sm text-ink-muted">
                        {localizedText(routine.description, language)}
                      </p>
                    </div>
                    <p className="text-xs font-medium text-ink-muted">
                      {t('library.blocks')}: {routine.blocks.length} · {t('library.formats')}:{' '}
                      {new Set(routine.blocks.map((block) => block.kind)).size}
                    </p>
                    <div className="mt-auto flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => addRoutine(routine)}
                        className={primaryButton}
                      >
                        {t('library.add')}
                      </button>
                      <Link to={`/library/${routine.id}`} className={secondaryButton}>
                        {t('library.details')}
                      </Link>
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
