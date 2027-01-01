import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ExerciseThumbnail } from '@/components/ExerciseThumbnail'
import { FilterChips } from '@/components/FilterChips'
import { LibraryFilterPanel } from '@/components/LibraryFilterPanel'
import { LibraryRoutineTags } from '@/components/LibraryRoutineTags'
import { equipmentIds, localizedText, sportIds } from '@/data/exercises'
import {
  defaultRoutineCategoryIds,
  createRoutineFromDefault,
  defaultRoutineEstimatedMinutes,
  defaultRoutines,
  routineDurationId,
  routineDurationIds,
  routineLevelIds,
  type DefaultRoutine,
} from '@/data/defaultRoutines'
import { useLibraryFilters } from '@/hooks/useLibraryFilters'
import { useRoutines } from '@/hooks/useRoutines'
import { supportedLanguages } from '@/i18n'
import { useStartLibraryRoutine } from '@/hooks/useStartLibraryRoutine'
import {
  createSearchText,
  matchesEquipment,
  matchesFacet,
  rankItems,
  searchItems,
  toggleSelection,
} from '@/lib/filter'
import { formatEstimate } from '@/lib/format'
import { routineExerciseNames, routineFigureId } from '@/lib/routineSummary'
import { firstDayOf, pairDays } from '@/lib/starter'
import { compactButton, secondaryButton } from '@/lib/styles'

const routineEquipment = defaultRoutines.map(({ equipment }) => equipment)

/** The description and the points of its own, in every language. */
function aboutTexts({ description, points }: DefaultRoutine): string[] {
  return [description, ...Object.values(points ?? {})].flatMap((text) => Object.values(text))
}

/** In every language, because the description does not repeat the exercises. */
function exerciseNames(routine: DefaultRoutine): string[] {
  const { blocks } = createRoutineFromDefault(routine, 'en')
  return supportedLanguages.flatMap(({ code }) => routineExerciseNames(blocks, code))
}

export function LibraryPage() {
  const { t, i18n } = useTranslation()
  const { routines: savedRoutines } = useRoutines()
  const startRoutine = useStartLibraryRoutine()
  const language = i18n.resolvedLanguage ?? i18n.language
  const blocksById = useMemo(
    () =>
      new Map(
        defaultRoutines.map((routine) => [
          routine.id,
          createRoutineFromDefault(routine, language).blocks,
        ]),
      ),
    [language],
  )
  const filtersState = useLibraryFilters(routineEquipment)
  const { filters, update: updateFilters } = filtersState
  const { query, levels, categories, sports, equipment, durations } = filters
  const detailsState = { librarySearch: filtersState.search }

  // Searchable text of each routine, prepared once per language and not on every keystroke.
  const searchTexts = useMemo(
    () =>
      new Map(
        defaultRoutines.map((routine) => {
          const name = createSearchText(Object.values(routine.name))
          const purpose = createSearchText(Object.values(routine.purpose))
          const description = createSearchText(aboutTexts(routine))
          const tags = createSearchText([
            t(`library.categories.${routine.category}`),
            ...routine.levels.map((id) => t(`library.levels.${id}`)),
            ...routine.sports.map((id) => t(`catalog.sports.${id}`)),
            ...routine.equipment.map((id) => t(`catalog.equipment.${id}`)),
            t(`library.durations.${routineDurationId(defaultRoutineEstimatedMinutes(routine))}`),
          ])
          const everything = createSearchText([
            ...Object.values(routine.name),
            ...Object.values(routine.purpose),
            ...aboutTexts(routine),
            ...exerciseNames(routine),
            ...tags.text.split('\n'),
          ])
          return [routine.id, { fields: [name, purpose, description], everything }] as const
        }),
      ),
    [t],
  )
  const hasQuery = query.trim().length > 0

  const filteredRoutines = useMemo(() => {
    const durationOf = (routine: DefaultRoutine) =>
      routineDurationId(defaultRoutineEstimatedMinutes(routine))
    const textOf = (routine: DefaultRoutine) => searchTexts.get(routine.id)
    const empty = createSearchText([])
    const matching = searchItems(
      defaultRoutines,
      query,
      (routine) => textOf(routine)?.everything ?? empty,
    ).filter(
      (routine) =>
        matchesFacet(levels, routine.levels) &&
        matchesFacet(categories, [routine.category]) &&
        matchesFacet(sports, routine.sports) &&
        matchesEquipment(equipment, routine.equipment) &&
        matchesFacet(durations, [durationOf(routine)]),
    )

    // Shortest first, then by name in the current language.
    const byMinutes = (a: DefaultRoutine, b: DefaultRoutine) =>
      defaultRoutineEstimatedMinutes(a) - defaultRoutineEstimatedMinutes(b) ||
      localizedText(a.name, language).localeCompare(localizedText(b.name, language), language)

    // A second day always goes right after its first day, even when it is shorter.
    if (!hasQuery) {
      return pairDays(matching.sort(byMinutes), (a, b) => a.category === b.category)
    }

    // With a query the best match comes first.
    const ranked = rankItems(matching, query, (routine) => textOf(routine)?.fields ?? [])
    const rankById = new Map(ranked.map(({ item, rank }) => [item.id, rank]))
    const ordered = ranked
      .map(({ item }) => item)
      .sort((a, b) => (rankById.get(a.id) ?? 4) - (rankById.get(b.id) ?? 4) || byMinutes(a, b))
    return pairDays(ordered, (a, b) => rankById.get(a.id) === rankById.get(b.id))
  }, [query, hasQuery, levels, categories, sports, equipment, durations, language, searchTexts])

  function renderCards(routines: readonly DefaultRoutine[]) {
    return (
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {routines.map((routine) => {
          const saved = savedRoutines.find((item) => item.libraryRoutineId === routine.id)
          const blocks = blocksById.get(routine.id) ?? []
          const names = routineExerciseNames(blocks, language)
          const figure = routineFigureId(blocks)
          // Its purpose names the first day of the pair, which the filters may have left out.
          const first = firstDayOf(routine)
          const apart = first !== undefined && !filteredRoutines.includes(first)
          return (
            <li key={routine.id}>
              <article className="relative flex h-full flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 sm:p-5">
                <div className="flex items-center gap-3">
                  <span className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-surface">
                    {figure ? <ExerciseThumbnail catalogId={figure} className="size-full" /> : null}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-heading font-semibold tracking-tight break-words">
                      <Link
                        to={`/library/${routine.id}`}
                        state={detailsState}
                        className="underline-offset-4 after:absolute after:inset-0 hover:underline"
                      >
                        {localizedText(routine.name, language)}
                      </Link>
                    </h3>
                    <p className="mt-1 text-detail font-medium">
                      {routine.levels.map((id) => t(`library.levels.${id}`)).join(', ')} ·{' '}
                      <span>{formatEstimate(defaultRoutineEstimatedMinutes(routine) * 60)}</span>
                    </p>
                    {saved ? (
                      <p className="mt-1 text-detail font-semibold">{t('library.added')}</p>
                    ) : null}
                  </div>
                </div>
                {apart ? null : (
                  <p className="text-reading break-words">
                    {localizedText(routine.purpose, language)}
                  </p>
                )}
                {names.length > 0 ? (
                  <p
                    className={`text-reading break-words text-ink-muted ${apart ? '' : 'max-sm:hidden'}`}
                  >
                    {names.slice(0, 3).join(', ')}
                    {names.length > 3 ? (
                      <span> {t('library.moreExercises', { count: names.length - 3 })}</span>
                    ) : null}
                  </p>
                ) : null}
                <div className="mt-auto flex items-end justify-between gap-3">
                  <LibraryRoutineTags routine={routine} levels={false} />
                  <button
                    type="button"
                    onClick={() => startRoutine(routine.id)}
                    aria-label={t('home.startRoutine', {
                      routine: localizedText(routine.name, language),
                    })}
                    className={`${compactButton} relative shrink-0`}
                  >
                    {t('routines.start')}
                  </button>
                </div>
              </article>
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <div className="flex flex-col gap-8 pb-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-title font-semibold tracking-tight">{t('library.title')}</h1>
      </header>

      <LibraryFilterPanel
        state={filtersState}
        searchLabel={t('library.search')}
        results={t('library.results', { count: filteredRoutines.length })}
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
      </LibraryFilterPanel>

      {filteredRoutines.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line p-6 text-center">
          <p className="text-reading text-ink-muted">{t('library.empty')}</p>
          <Link to="/routines/generate" className={secondaryButton}>
            {t('routineGenerator.page.title')}
          </Link>
        </div>
      ) : null}

      {hasQuery && filteredRoutines.length > 0 ? (
        <section aria-labelledby="library-best-matches" className="flex flex-col gap-4">
          <h2 id="library-best-matches" className="text-heading font-semibold tracking-tight">
            {t('library.bestMatches')}
          </h2>
          {renderCards(filteredRoutines)}
        </section>
      ) : null}

      {hasQuery
        ? null
        : defaultRoutineCategoryIds.map((category) => {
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
                  className="text-heading font-semibold tracking-tight"
                >
                  {t(`library.categories.${category}`)}
                </h2>
                {renderCards(routines)}
              </section>
            )
          })}
    </div>
  )
}
