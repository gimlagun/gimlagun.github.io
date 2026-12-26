import { useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { ExerciseThumbnail } from '@/components/ExerciseThumbnail'
import { CheckIcon } from '@/components/CheckIcon'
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
import { usePlans } from '@/hooks/usePlans'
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
import { routineExerciseNames, routineFigureId } from '@/lib/routineSummary'
import { swapPreferences } from '@/lib/suggestions'
import { blocksEquipment, libraryVersion, loadLibraryDrafts } from '@/lib/libraryVersion'
import { chipClass, inputField, primaryButton, secondaryButton } from '@/lib/styles'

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

const filterKeys = ['q', 'level', 'category', 'sport', 'equipment', 'duration']

/** Whether the address says anything about filters, even that the equipment one is off. */
function hasFilterParams(params: URLSearchParams): boolean {
  return filterKeys.some((key) => params.has(key))
}

function sameSet(first: readonly string[], second: readonly string[]): boolean {
  return first.length === second.length && first.every((item) => second.includes(item))
}

/** The equipment the user already gave, when it narrows the library without emptying it. */
function equipmentPreset(available: readonly string[] | undefined): EquipmentId[] | null {
  if (!available) {
    return null
  }

  const fits = defaultRoutines.filter((routine) => matchesEquipment(available, routine.equipment))
  return fits.length > 0 && fits.length < defaultRoutines.length
    ? equipmentIds.filter((id) => available.includes(id))
    : null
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

function filterParams(filters: LibraryFilters, hasPreset: boolean): URLSearchParams {
  const values = {
    q: filters.query,
    level: filters.levels.join(','),
    category: filters.categories.join(','),
    sport: filters.sports.join(','),
    equipment: filters.equipment.length === 0 && hasPreset ? 'any' : filters.equipment.join(','),
    duration: filters.durations.join(','),
  }

  return new URLSearchParams(Object.entries(values).filter(([, value]) => value !== ''))
}

/** The filters the user chose; the equipment they already gave does not count. */
function facetCount(filters: LibraryFilters, preset: readonly string[] | null): number {
  return (
    filters.levels.length +
    filters.categories.length +
    filters.sports.length +
    (preset && sameSet(filters.equipment, preset) ? 0 : filters.equipment.length) +
    filters.durations.length
  )
}

export function LibraryPage() {
  const { t, i18n } = useTranslation()
  const { routines: savedRoutines } = useRoutines()
  const startRoutine = useStartLibraryRoutine()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { activePlans } = usePlans()
  const [drafts] = useState(loadLibraryDrafts)
  const versions = useMemo(
    () =>
      new Map(
        defaultRoutines.map((routine) => [
          routine.id,
          libraryVersion(routine, savedRoutines, drafts, language),
        ]),
      ),
    [drafts, savedRoutines, language],
  )
  const [preset] = useState(() => equipmentPreset(swapPreferences(activePlans)?.equipment))
  const moreFiltersId = useId()
  const [searchParams, setSearchParams] = useSearchParams()
  // The address keeps the filters, so coming back from a routine restores them.
  const [filters, setFilters] = useState(() =>
    hasFilterParams(searchParams) || !preset
      ? readFilters(searchParams)
      : { ...noFilters, equipment: preset },
  )
  const [showMoreFilters, setShowMoreFilters] = useState(() => facetCount(filters, preset) > 0)
  const { query, levels, categories, sports, equipment, durations } = filters
  const detailsState = { librarySearch: filterParams(filters, preset !== null).toString() }

  function updateFilters(patch: Partial<LibraryFilters>) {
    const next = { ...filters, ...patch }
    setFilters(next)
    setSearchParams(filterParams(next, preset !== null), { replace: true })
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

  const secondaryFilterCount = facetCount(filters, preset)
  const usingPreset = preset !== null && sameSet(equipment, preset)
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

        {preset ? (
          <div>
            <button
              type="button"
              aria-pressed={usingPreset}
              onClick={() => updateFilters({ equipment: usingPreset ? [] : preset })}
              className={chipClass(usingPreset)}
            >
              {usingPreset ? <CheckIcon /> : null}
              {t('library.myEquipment')}
            </button>
          </div>
        ) : null}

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
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line p-6 text-center">
          <p className="text-sm text-ink-muted">{t('library.empty')}</p>
          <Link to="/routines/generate" className={secondaryButton}>
            {t('routineGenerator.page.title')}
          </Link>
        </div>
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
                const blocks = version?.routine.blocks ?? []
                const names = routineExerciseNames(blocks, language)
                const figure = routineFigureId(blocks)
                return (
                  <li key={routine.id}>
                    <article className="flex h-full flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 sm:p-5">
                      <div className="flex items-center gap-3">
                        <span className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-surface">
                          {figure ? (
                            <ExerciseThumbnail catalogId={figure} className="size-full" />
                          ) : null}
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-lg font-semibold tracking-tight break-words">
                            <Link
                              to={`/library/${routine.id}`}
                              state={detailsState}
                              className="underline-offset-4 hover:underline"
                            >
                              {localizedText(routine.name, language)}
                            </Link>
                          </h3>
                          <p className="mt-1 text-xs font-medium text-ink-muted">
                            {routine.levels.map((id) => t(`library.levels.${id}`)).join(', ')} ·{' '}
                            <span>
                              {formatEstimate(
                                version
                                  ? routineEstimatedSeconds(version.routine)
                                  : defaultRoutineEstimatedMinutes(routine) * 60,
                              )}
                            </span>
                          </p>
                          {version?.changed ? (
                            <p className="mt-1 text-xs font-semibold text-accent">
                              {t('tailor.yourVersion')}
                            </p>
                          ) : saved ? (
                            <p className="mt-1 text-xs font-semibold text-accent">
                              {t('library.added')}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      <p className="hidden text-sm break-words text-ink-muted sm:line-clamp-2">
                        {localizedText(routine.description, language)}
                      </p>
                      {names.length > 0 ? (
                        <p className="text-sm break-words">
                          {names.slice(0, 3).join(', ')}
                          {names.length > 3 ? (
                            <span className="text-ink-muted">
                              {' '}
                              {t('library.moreExercises', { count: names.length - 3 })}
                            </span>
                          ) : null}
                        </p>
                      ) : null}
                      <LibraryRoutineTags
                        routine={routine}
                        levels={false}
                        equipment={version?.changed ? blocksEquipment(blocks) : undefined}
                      />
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
