import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { LibraryRoutineTags } from '@/components/LibraryRoutineTags'
import { localizedText } from '@/data/exercises'
import {
  createRoutineFromDefault,
  defaultRoutineCategoryIds,
  defaultRoutines,
  routineLevelIds,
  type DefaultRoutine,
  type RoutineLevelId,
} from '@/data/defaultRoutines'
import { useRoutines } from '@/hooks/useRoutines'
import { inputField, primaryButton, secondaryButton } from '@/lib/styles'

function levelChipClass(active: boolean): string {
  return `rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
    active
      ? 'border-accent bg-accent-soft text-accent'
      : 'border-line text-ink-muted hover:bg-surface-raised'
  }`
}

export function LibraryPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { createRoutine } = useRoutines()
  const language = i18n.resolvedLanguage ?? i18n.language
  const [query, setQuery] = useState('')
  const [level, setLevel] = useState<RoutineLevelId | 'all'>('all')

  const filteredRoutines = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    const matchesTag = (id: string, label: string) =>
      id.includes(normalized) || label.toLowerCase().includes(normalized)

    return defaultRoutines.filter((routine) => {
      const matchesLevel = level === 'all' || routine.levels.includes(level)
      const matchesQuery =
        normalized.length === 0 ||
        Object.values(routine.name).some((name) => name.toLowerCase().includes(normalized)) ||
        Object.values(routine.description).some((description) =>
          description.toLowerCase().includes(normalized),
        ) ||
        routine.levels.some((item) => matchesTag(item, t(`library.levels.${item}`))) ||
        routine.sports.some((item) => matchesTag(item, t(`catalog.sports.${item}`))) ||
        routine.equipment.some((item) => matchesTag(item, t(`catalog.equipment.${item}`)))

      return matchesLevel && matchesQuery
    })
  }, [query, level, t])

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

      <div className="flex flex-col gap-3">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('library.search')}
          aria-label={t('library.search')}
          className={inputField}
        />
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            aria-pressed={level === 'all'}
            onClick={() => setLevel('all')}
            className={levelChipClass(level === 'all')}
          >
            {t('library.allLevels')}
          </button>
          {routineLevelIds.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={level === id}
              onClick={() => setLevel(id)}
              className={levelChipClass(level === id)}
            >
              {t(`library.levels.${id}`)}
            </button>
          ))}
        </div>
      </div>

      {filteredRoutines.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-ink-muted">
          {t('library.empty')}
        </p>
      ) : null}

      {defaultRoutineCategoryIds.map((category) => {
        const routines = filteredRoutines.filter((routine) => routine.category === category)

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
                      <LibraryRoutineTags routine={routine} className="mt-3" />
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
