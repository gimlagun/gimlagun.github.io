import { useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { FilterChips } from '@/components/FilterChips'
import { LibraryRoutineTags } from '@/components/LibraryRoutineTags'
import { PlanDisclaimer } from '@/components/PlanDisclaimer'
import {
  equipmentIds,
  localizedText,
  sportIds,
  type EquipmentId,
  type SportId,
} from '@/data/exercises'
import {
  createRoutineFromDefault,
  defaultRoutineCategoryIds,
  defaultRoutineEstimatedMinutes,
  defaultRoutines,
  routineDurationId,
  routineDurationIds,
  routineLevelIds,
  type DefaultRoutine,
  type DefaultRoutineCategoryId,
  type RoutineDurationId,
  type RoutineLevelId,
} from '@/data/defaultRoutines'
import { libraryPlans } from '@/data/libraryPlans'
import { useRoutines } from '@/hooks/useRoutines'
import { matchesFacet, matchesQuery, toggleSelection } from '@/lib/filter'
import { formatEstimate } from '@/lib/format'
import { inputField, primaryButton, secondaryButton } from '@/lib/styles'

export function LibraryPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { createRoutine } = useRoutines()
  const language = i18n.resolvedLanguage ?? i18n.language
  const moreFiltersId = useId()
  const [query, setQuery] = useState('')
  const [levels, setLevels] = useState<RoutineLevelId[]>([])
  const [categories, setCategories] = useState<DefaultRoutineCategoryId[]>([])
  const [sports, setSports] = useState<SportId[]>([])
  const [equipment, setEquipment] = useState<EquipmentId[]>([])
  const [durations, setDurations] = useState<RoutineDurationId[]>([])
  const [showMoreFilters, setShowMoreFilters] = useState(false)

  const filteredRoutines = useMemo(() => {
    const matching = defaultRoutines.filter((routine) => {
      const duration = routineDurationId(defaultRoutineEstimatedMinutes(routine))
      const texts = [
        ...Object.values(routine.name),
        ...Object.values(routine.description),
        t(`library.categories.${routine.category}`),
        ...routine.levels.map((id) => t(`library.levels.${id}`)),
        ...routine.sports.map((id) => t(`catalog.sports.${id}`)),
        ...routine.equipment.map((id) => t(`catalog.equipment.${id}`)),
        t(`library.durations.${duration}`),
      ]

      return (
        matchesQuery(query, texts) &&
        matchesFacet(levels, routine.levels) &&
        matchesFacet(categories, [routine.category]) &&
        matchesFacet(sports, routine.sports) &&
        matchesFacet(equipment, routine.equipment) &&
        matchesFacet(durations, [duration])
      )
    })

    // Shortest first within each category section, then by name in the current language.
    return matching.sort(
      (a, b) =>
        defaultRoutineEstimatedMinutes(a) - defaultRoutineEstimatedMinutes(b) ||
        localizedText(a.name, language).localeCompare(localizedText(b.name, language), language),
    )
  }, [query, levels, categories, sports, equipment, durations, language, t])

  const secondaryFilterCount =
    levels.length + categories.length + durations.length + sports.length + equipment.length
  const hasFilters = query.trim().length > 0 || secondaryFilterCount > 0

  function clearFilters() {
    setQuery('')
    setLevels([])
    setCategories([])
    setSports([])
    setEquipment([])
    setDurations([])
  }

  function addRoutine(routine: DefaultRoutine) {
    createRoutine(createRoutineFromDefault(routine, language))
    navigate('/routines')
  }

  return (
    <div className="flex flex-col gap-8 pb-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('library.title')}</h1>
        <p className="text-ink-muted">{t('library.subtitle')}</p>
      </header>

      <section
        id="library-plans"
        aria-labelledby="library-plans-heading"
        className="flex flex-col gap-4"
      >
        <div>
          <h2
            id="library-plans-heading"
            className="text-xl font-semibold tracking-tight sm:text-2xl"
          >
            {t('library.plansTitle')}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">{t('library.plansSubtitle')}</p>
        </div>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {libraryPlans.map((plan) => (
            <li key={plan.id}>
              <article className="flex h-full flex-col gap-2 rounded-2xl border border-line bg-surface-raised p-5">
                <h3 className="text-lg font-semibold tracking-tight">
                  <Link
                    to={`/library/plans/${plan.id}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {localizedText(plan.name, language)}
                  </Link>
                </h3>
                <p className="text-sm text-ink-muted">
                  {localizedText(plan.description, language)}
                </p>
                <p className="mt-auto text-xs font-medium text-ink-muted">
                  {plan.goals.map((goal) => t(`planGenerator.goals.${goal}`)).join(' · ')} ·{' '}
                  {t('library.planDays', { days: plan.dayCounts.join('/') })}
                </p>
              </article>
            </li>
          ))}
        </ul>
        <PlanDisclaimer />
      </section>

      <section
        aria-label={t('library.filters')}
        className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-4 sm:p-5"
      >
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('library.search')}
          aria-label={t('library.search')}
          className={inputField}
        />

        <div className="border-t border-line pt-3">
          <button
            type="button"
            aria-expanded={showMoreFilters}
            aria-controls={moreFiltersId}
            onClick={() => setShowMoreFilters((value) => !value)}
            className="flex w-full items-center justify-between gap-2 text-sm font-medium"
          >
            <span className="flex items-center gap-2">
              {t('library.moreFilters')}
              {secondaryFilterCount > 0 ? (
                <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">
                  {secondaryFilterCount}
                </span>
              ) : null}
            </span>
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`size-4 transition-transform ${showMoreFilters ? 'rotate-180' : ''}`}
            >
              <path d="m4 6 4 4 4-4" />
            </svg>
          </button>

          <div
            id={moreFiltersId}
            className={showMoreFilters ? 'mt-4 flex flex-col gap-4' : 'hidden'}
          >
            <FilterChips
              legend={t('library.level')}
              allLabel={t('library.allLevels')}
              options={routineLevelIds.map((id) => ({ id, label: t(`library.levels.${id}`) }))}
              selected={levels}
              onToggle={(id) => setLevels((previous) => toggleSelection(previous, id))}
              onClear={() => setLevels([])}
            />
            <FilterChips
              legend={t('library.category')}
              allLabel={t('library.allCategories')}
              options={defaultRoutineCategoryIds.map((id) => ({
                id,
                label: t(`library.categories.${id}`),
              }))}
              selected={categories}
              onToggle={(id) => setCategories((previous) => toggleSelection(previous, id))}
              onClear={() => setCategories([])}
            />
            <FilterChips
              legend={t('library.duration')}
              allLabel={t('library.allDurations')}
              options={routineDurationIds.map((id) => ({
                id,
                label: t(`library.durations.${id}`),
              }))}
              selected={durations}
              onToggle={(id) => setDurations((previous) => toggleSelection(previous, id))}
              onClear={() => setDurations([])}
            />
            <FilterChips
              legend={t('library.sport')}
              allLabel={t('library.allSports')}
              options={sportIds.map((id) => ({ id, label: t(`catalog.sports.${id}`) }))}
              selected={sports}
              onToggle={(id) => setSports((previous) => toggleSelection(previous, id))}
              onClear={() => setSports([])}
              visibleLimit={8}
            />
            <FilterChips
              legend={t('library.equipment')}
              allLabel={t('library.allEquipment')}
              options={equipmentIds.map((id) => ({ id, label: t(`catalog.equipment.${id}`) }))}
              selected={equipment}
              onToggle={(id) => setEquipment((previous) => toggleSelection(previous, id))}
              onClear={() => setEquipment([])}
              visibleLimit={8}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <p aria-live="polite" className="text-sm text-ink-muted">
            {t('library.results', { count: filteredRoutines.length })}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="text-sm font-medium text-accent underline-offset-4 hover:underline"
            >
              {t('library.clearFilters')}
            </button>
          ) : null}
        </div>
      </section>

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
                        <Link
                          to={`/library/${routine.id}`}
                          className="underline-offset-4 hover:underline"
                        >
                          {localizedText(routine.description, language)}
                        </Link>
                      </p>
                      <LibraryRoutineTags routine={routine} className="mt-3" />
                    </div>
                    <p className="text-xs font-medium text-ink-muted">
                      {t('routines.estimatedTime')}:{' '}
                      <span className="font-semibold text-ink">
                        {formatEstimate(defaultRoutineEstimatedMinutes(routine) * 60)}
                      </span>{' '}
                      · {t('library.blocks')}: {routine.blocks.length} · {t('library.formats')}:{' '}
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
