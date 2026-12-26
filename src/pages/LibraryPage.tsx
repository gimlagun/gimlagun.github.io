import { useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { FilterChips } from '@/components/FilterChips'
import { LibraryRoutineTags } from '@/components/LibraryRoutineTags'
import {
  equipmentIds,
  localizedText,
  sportIds,
  type EquipmentId,
  type SportId,
} from '@/data/exercises'
import {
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
import { useRoutines } from '@/hooks/useRoutines'
import { useStartLibraryRoutine } from '@/hooks/useStartLibraryRoutine'
import {
  createSearchText,
  matchesEquipment,
  matchesFacet,
  searchItems,
  toggleSelection,
} from '@/lib/filter'
import { routineEstimatedSeconds } from '@/lib/blocks'
import { formatEstimate } from '@/lib/format'
import {
  blocksEquipment,
  libraryVersion,
  loadLibraryDrafts,
  type LibraryVersion,
} from '@/lib/libraryVersion'
import { inputField, primaryButton, secondaryButton } from '@/lib/styles'

type LibraryFilters = {
  query: string
  levels: RoutineLevelId[]
  categories: DefaultRoutineCategoryId[]
  sports: SportId[]
  equipment: EquipmentId[]
  durations: RoutineDurationId[]
}

const noFilters: LibraryFilters = {
  query: '',
  levels: [],
  categories: [],
  sports: [],
  equipment: [],
  durations: [],
}

/** Reads one facet from the address, ignoring values the app does not know. */
function readFacet<T extends string>(params: URLSearchParams, key: string, ids: readonly T[]): T[] {
  const values = params.get(key)?.split(',') ?? []
  return ids.filter((id) => values.includes(id))
}

function readFilters(params: URLSearchParams): LibraryFilters {
  return {
    query: params.get('q') ?? '',
    levels: readFacet(params, 'level', routineLevelIds),
    categories: readFacet(params, 'category', defaultRoutineCategoryIds),
    sports: readFacet(params, 'sport', sportIds),
    equipment: readFacet(params, 'equipment', equipmentIds),
    durations: readFacet(params, 'duration', routineDurationIds),
  }
}

function filterParams(filters: LibraryFilters): URLSearchParams {
  const values = {
    q: filters.query,
    level: filters.levels.join(','),
    category: filters.categories.join(','),
    sport: filters.sports.join(','),
    equipment: filters.equipment.join(','),
    duration: filters.durations.join(','),
  }

  return new URLSearchParams(Object.entries(values).filter(([, value]) => value !== ''))
}

function facetCount(filters: LibraryFilters): number {
  return (
    filters.levels.length +
    filters.categories.length +
    filters.sports.length +
    filters.equipment.length +
    filters.durations.length
  )
}

export function LibraryPage() {
  const { t, i18n } = useTranslation()
  const { routines: savedRoutines } = useRoutines()
  const startRoutine = useStartLibraryRoutine()
  const language = i18n.resolvedLanguage ?? i18n.language
  // Only the routines the user saved or changed need a version built.
  const [drafts] = useState(loadLibraryDrafts)
  const versions = useMemo(() => {
    const found = new Map<string, LibraryVersion>()
    for (const routine of defaultRoutines) {
      if (drafts.has(routine.id) || savedRoutines.some((item) => item.libraryId === routine.id)) {
        found.set(routine.id, libraryVersion(routine, savedRoutines, drafts, language))
      }
    }

    return found
  }, [drafts, savedRoutines, language])
  const moreFiltersId = useId()
  const [searchParams, setSearchParams] = useSearchParams()
  // The address keeps the filters, so coming back from a routine restores them.
  const [filters, setFilters] = useState(() => readFilters(searchParams))
  const [showMoreFilters, setShowMoreFilters] = useState(() => facetCount(filters) > 0)
  const { query, levels, categories, sports, equipment, durations } = filters
  const detailsState = { librarySearch: filterParams(filters).toString() }

  function updateFilters(patch: Partial<LibraryFilters>) {
    const next = { ...filters, ...patch }
    setFilters(next)
    setSearchParams(filterParams(next), { replace: true })
  }

  const filteredRoutines = useMemo(() => {
    const durationOf = (routine: DefaultRoutine) =>
      routineDurationId(defaultRoutineEstimatedMinutes(routine))
    const matching = searchItems(defaultRoutines, query, (routine) =>
      createSearchText([
        ...Object.values(routine.name),
        ...Object.values(routine.description),
        t(`library.categories.${routine.category}`),
        ...routine.levels.map((id) => t(`library.levels.${id}`)),
        ...routine.sports.map((id) => t(`catalog.sports.${id}`)),
        ...routine.equipment.map((id) => t(`catalog.equipment.${id}`)),
        t(`library.durations.${durationOf(routine)}`),
      ]),
    ).filter(
      (routine) =>
        matchesFacet(levels, routine.levels) &&
        matchesFacet(categories, [routine.category]) &&
        matchesFacet(sports, routine.sports) &&
        matchesEquipment(equipment, routine.equipment) &&
        matchesFacet(durations, [durationOf(routine)]),
    )

    // Shortest first within each category section, then by name in the current language.
    return matching.sort(
      (a, b) =>
        defaultRoutineEstimatedMinutes(a) - defaultRoutineEstimatedMinutes(b) ||
        localizedText(a.name, language).localeCompare(localizedText(b.name, language), language),
    )
  }, [query, levels, categories, sports, equipment, durations, language, t])

  const secondaryFilterCount = facetCount(filters)
  const hasFilters = query.trim().length > 0 || secondaryFilterCount > 0

  return (
    <div className="flex flex-col gap-8 pb-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('library.title')}</h1>
      </header>

      <section
        aria-label={t('library.filters')}
        className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-4 sm:p-5"
      >
        <input
          type="search"
          value={query}
          onChange={(event) => updateFilters({ query: event.target.value })}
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
              onToggle={(id) => updateFilters({ levels: toggleSelection(levels, id) })}
              onClear={() => updateFilters({ levels: [] })}
            />
            <FilterChips
              legend={t('library.category')}
              allLabel={t('library.allCategories')}
              options={defaultRoutineCategoryIds.map((id) => ({
                id,
                label: t(`library.categories.${id}`),
              }))}
              selected={categories}
              onToggle={(id) => updateFilters({ categories: toggleSelection(categories, id) })}
              onClear={() => updateFilters({ categories: [] })}
            />
            <FilterChips
              legend={t('library.duration')}
              allLabel={t('library.allDurations')}
              options={routineDurationIds.map((id) => ({
                id,
                label: t(`library.durations.${id}`),
              }))}
              selected={durations}
              onToggle={(id) => updateFilters({ durations: toggleSelection(durations, id) })}
              onClear={() => updateFilters({ durations: [] })}
            />
            <FilterChips
              legend={t('library.sport')}
              allLabel={t('library.allSports')}
              options={sportIds.map((id) => ({ id, label: t(`catalog.sports.${id}`) }))}
              selected={sports}
              onToggle={(id) => updateFilters({ sports: toggleSelection(sports, id) })}
              onClear={() => updateFilters({ sports: [] })}
              visibleLimit={8}
            />
            <FilterChips
              legend={t('library.equipment')}
              allLabel={t('library.allEquipment')}
              options={equipmentIds.map((id) => ({ id, label: t(`catalog.equipment.${id}`) }))}
              selected={equipment}
              onToggle={(id) => updateFilters({ equipment: toggleSelection(equipment, id) })}
              onClear={() => updateFilters({ equipment: [] })}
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
              onClick={() => updateFilters(noFilters)}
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
              {routines.map((routine) => {
                const saved = savedRoutines.find((item) => item.libraryId === routine.id)
                const version = versions.get(routine.id)
                const blocks = version?.routine.blocks

                return (
                  <li key={routine.id}>
                    <article className="flex h-full flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
                      <div>
                        <h3 className="text-lg font-semibold tracking-tight">
                          <Link
                            to={`/library/${routine.id}`}
                            state={detailsState}
                            className="underline-offset-4 hover:underline"
                          >
                            {localizedText(routine.name, language)}
                          </Link>
                        </h3>
                        <p className="mt-1 text-sm text-ink-muted">
                          <Link
                            to={`/library/${routine.id}`}
                            state={detailsState}
                            className="underline-offset-4 hover:underline"
                          >
                            {localizedText(routine.description, language)}
                          </Link>
                        </p>
                        <LibraryRoutineTags
                          routine={routine}
                          equipment={
                            version?.changed && blocks ? blocksEquipment(blocks) : undefined
                          }
                          className="mt-3"
                        />
                        {version?.changed ? (
                          <p className="mt-3 text-xs font-semibold text-accent">
                            {t('tailor.yourVersion')}
                          </p>
                        ) : saved ? (
                          <p className="mt-3 text-xs font-semibold text-accent">
                            {t('library.added')}
                          </p>
                        ) : null}
                      </div>
                      <p className="text-xs font-medium text-ink-muted">
                        {t('routines.estimatedTime')}:{' '}
                        <span className="font-semibold text-ink">
                          {formatEstimate(
                            version
                              ? routineEstimatedSeconds(version.routine)
                              : defaultRoutineEstimatedMinutes(routine) * 60,
                          )}
                        </span>{' '}
                        · {t('library.blocks')}: {(blocks ?? routine.blocks).length} ·{' '}
                        {t('library.formats')}:{' '}
                        {new Set((blocks ?? routine.blocks).map((block) => block.kind)).size}
                      </p>
                      <div className="mt-auto flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startRoutine(routine.id)}
                          aria-label={t('home.startRoutine', {
                            routine: localizedText(routine.name, language),
                          })}
                          className={primaryButton}
                        >
                          {t('routines.start')}
                        </button>
                        {saved ? (
                          <Link to={`/routines/${saved.id}`} className={secondaryButton}>
                            {t('library.open')}
                          </Link>
                        ) : (
                          <Link
                            to={`/library/${routine.id}`}
                            state={detailsState}
                            className={secondaryButton}
                          >
                            {t('library.details')}
                          </Link>
                        )}
                      </div>
                    </article>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
