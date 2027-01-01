import { useMemo } from 'react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ExerciseThumbnail } from '@/components/ExerciseThumbnail'
import { FilterChips } from '@/components/FilterChips'
import { LibraryFilterPanel } from '@/components/LibraryFilterPanel'
import { routineDurationId, routineDurationIds, routineLevelIds } from '@/data/defaultRoutines'
import { equipmentIds, localizedText, sportIds, type EquipmentId } from '@/data/exercises'
import {
  libraryPlanGear,
  libraryPlanGroup,
  libraryPlanGroupIds,
  libraryPlanLongestMinutes,
  libraryPlans,
  libraryPlanSports,
} from '@/data/libraryPlans'
import { useHashHeading } from '@/hooks/useHashHeading'
import { useLibraryFilters } from '@/hooks/useLibraryFilters'
import {
  createSearchText,
  matchesEquipment,
  matchesFacet,
  searchItems,
  toggleSelection,
} from '@/lib/filter'
import { formatEstimate } from '@/lib/format'
import { timesAWeek } from '@/lib/planTimes'
import { secondaryButton } from '@/lib/styles'

/** What a card and the filters say of a plan. It comes from its routines, which never change. */
const plans = libraryPlans.map((plan) => ({
  plan,
  group: libraryPlanGroup(plan),
  gear: libraryPlanGear(plan),
  sports: libraryPlanSports(plan),
  minutes: libraryPlanLongestMinutes(plan),
}))
type PlanEntry = (typeof plans)[number]

const planGear = plans.map(({ gear }) => gear)
// Only what some plan has: a chip that leaves nothing helps nobody.
const equipmentChoices = equipmentIds.filter((id) => plans.some(({ gear }) => gear.includes(id)))
const sportChoices = sportIds.filter((id) => plans.some(({ sports }) => sports.includes(id)))
const durationChoices = routineDurationIds.filter((id) =>
  plans.some(({ minutes }) => routineDurationId(minutes) === id),
)

function gearText(gear: readonly EquipmentId[], t: TFunction): string {
  return gear.length > 0
    ? gear.map((id) => t(`catalog.equipment.${id}`)).join(', ')
    : t('plans.noEquipment')
}

function ReadyMadePlanCard({ entry, search }: { entry: PlanEntry; search: string }) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { plan, gear, minutes } = entry
  const details = [
    ...plan.levels.map((level) => t(`library.levels.${level}`)),
    // The group already says that it is for a sport.
    ...plan.goals
      .filter((goal) => goal !== 'sport')
      .map((goal) => t(`planGenerator.goals.${goal}`)),
  ]

  const facts = (
    <>
      <p className="font-medium">{gearText(gear, t)}</p>
      <p className="text-ink-muted">{details.join(' · ')}</p>
    </>
  )

  return (
    <article className="flex h-full flex-col gap-3 p-3 md:rounded-2xl md:border md:border-line md:bg-surface-raised md:p-5">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="flex size-20 shrink-0 rounded-xl bg-surface">
          <ExerciseThumbnail catalogId={plan.figure} className="size-full" />
        </span>
        <div className="min-w-0">
          <h4 className="text-reading font-semibold tracking-tight break-words md:text-heading">
            <Link
              to={`/plans/library/${plan.id}`}
              state={{ plansSearch: search }}
              className="underline-offset-4 hover:underline"
            >
              {localizedText(plan.name, language)}
            </Link>
          </h4>
          <p className="mt-1 text-detail font-medium">
            {timesAWeek(plan.dayCounts, t)} · <span>{formatEstimate(minutes * 60)}</span>
          </p>
          {/* A phone has a row for each plan, and the description is on its page. */}
          <div className="text-detail md:hidden">{facts}</div>
        </div>
      </div>
      <p className="text-reading break-words text-ink-muted max-md:hidden">
        {localizedText(plan.description, language)}
      </p>
      <div className="mt-auto flex flex-col gap-1 text-detail max-md:hidden">{facts}</div>
    </article>
  )
}

/** The ready-made plans by who they are for, with the filters of the library. */
export function ReadyMadePlans() {
  const { t } = useTranslation()
  const headingRef = useHashHeading('ready-made-plans')
  const state = useLibraryFilters(planGear, { withCategories: false })
  const { filters, update } = state
  const { query, levels, sports, equipment, durations } = filters

  const searchTexts = useMemo(
    () =>
      new Map(
        plans.map(({ plan, group, gear, sports }) => [
          plan.id,
          createSearchText([
            ...Object.values(plan.name),
            ...Object.values(plan.description),
            t(`plans.groups.${group}`),
            ...plan.goals.map((goal) => t(`planGenerator.goals.${goal}`)),
            ...plan.levels.map((level) => t(`library.levels.${level}`)),
            ...sports.map((id) => t(`catalog.sports.${id}`)),
            gearText(gear, t),
          ]),
        ]),
      ),
    [t],
  )
  const empty = createSearchText([])
  const found = searchItems(plans, query, ({ plan }) => searchTexts.get(plan.id) ?? empty).filter(
    (entry) =>
      matchesFacet(levels, entry.plan.levels) &&
      matchesFacet(sports, entry.sports) &&
      matchesEquipment(equipment, entry.gear) &&
      matchesFacet(durations, [routineDurationId(entry.minutes)]),
  )

  return (
    <section
      id="ready-made-plans"
      aria-labelledby="ready-made-plans-heading"
      className="flex flex-col gap-6"
    >
      <h2
        id="ready-made-plans-heading"
        ref={headingRef}
        tabIndex={-1}
        className="scroll-mt-24 text-heading font-semibold tracking-tight"
      >
        {t('plans.readyMadeTitle')}
      </h2>

      <LibraryFilterPanel
        state={state}
        searchLabel={t('plans.search')}
        results={t('plans.results', { count: found.length })}
      >
        {/* What one has at hand rules out most plans, so it comes first. */}
        <FilterChips
          legend={t('library.equipment')}
          allLabel={t('library.allEquipment')}
          options={equipmentChoices.map((id) => ({ id, label: t(`catalog.equipment.${id}`) }))}
          selected={equipment}
          onToggle={(id) => update({ equipment: toggleSelection(equipment, id) })}
          onClear={() => update({ equipment: [] })}
        />
        <FilterChips
          legend={t('library.sport')}
          allLabel={t('library.allSports')}
          options={sportChoices.map((id) => ({ id, label: t(`catalog.sports.${id}`) }))}
          selected={sports}
          onToggle={(id) => update({ sports: toggleSelection(sports, id) })}
          onClear={() => update({ sports: [] })}
        />
        <FilterChips
          legend={t('library.level')}
          allLabel={t('library.allLevels')}
          options={routineLevelIds.map((id) => ({ id, label: t(`library.levels.${id}`) }))}
          selected={levels}
          onToggle={(id) => update({ levels: toggleSelection(levels, id) })}
          onClear={() => update({ levels: [] })}
        />
        <FilterChips
          legend={t('library.duration')}
          allLabel={t('library.allDurations')}
          options={durationChoices.map((id) => ({ id, label: t(`library.durations.${id}`) }))}
          selected={durations}
          onToggle={(id) => update({ durations: toggleSelection(durations, id) })}
          onClear={() => update({ durations: [] })}
        />
      </LibraryFilterPanel>

      {found.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line p-6 text-center">
          <p className="text-reading text-ink-muted">{t('plans.noMatches')}</p>
          <Link to="/plans/generate" className={secondaryButton}>
            {t('plans.offer.make')}
          </Link>
        </div>
      ) : null}

      {libraryPlanGroupIds.map((group) => {
        const entries = found.filter((entry) => entry.group === group)
        return entries.length > 0 ? (
          <section
            key={group}
            aria-labelledby={`ready-made-${group}`}
            className="flex flex-col gap-3"
          >
            <h3 id={`ready-made-${group}`} className="text-reading font-semibold">
              {t(`plans.groups.${group}`)}
            </h3>
            <ul className="max-md:divide-y max-md:divide-line max-md:overflow-hidden max-md:rounded-2xl max-md:border max-md:border-line max-md:bg-surface-raised md:grid md:grid-cols-2 md:gap-4 xl:grid-cols-3">
              {entries.map((entry) => (
                <li key={entry.plan.id}>
                  <ReadyMadePlanCard entry={entry} search={state.search} />
                </li>
              ))}
            </ul>
          </section>
        ) : null
      })}
    </section>
  )
}
