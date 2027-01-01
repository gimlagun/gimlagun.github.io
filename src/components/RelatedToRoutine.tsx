import { useMemo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, type LinkProps } from 'react-router-dom'
import { createRoutineFromDefault, type DefaultRoutine } from '@/data/defaultRoutines'
import { localizedText } from '@/data/exercises'
import { libraryPlanLongestMinutes } from '@/data/libraryPlans'
import { plansWithRoutine, similarRoutines } from '@/data/relatedRoutines'
import { formatEstimate } from '@/lib/format'
import { timesAWeek } from '@/lib/planTimes'
import { ExerciseThumbnail } from './ExerciseThumbnail'
import { RoutineFigure } from './RoutineFigure'
import { RoutineStats } from './RoutineStats'

function RelatedList({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-heading font-semibold tracking-tight">
        {title}
      </h2>
      <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface-raised">
        {children}
      </ul>
    </section>
  )
}

function RelatedRow({
  to,
  state,
  figure,
  name,
  about,
  facts,
}: {
  to: string
  state?: LinkProps['state']
  figure: ReactNode
  name: string
  about: string
  facts: ReactNode
}) {
  return (
    <li className="relative flex items-center gap-3 p-3 transition-colors hover:bg-surface sm:px-4">
      {figure}
      <div className="min-w-0 flex-1">
        <h3 className="text-reading font-medium break-words">
          {/* The whole row opens the page, and only the name is read as the link. */}
          <Link
            to={to}
            state={state}
            className="underline-offset-4 after:absolute after:inset-0 hover:underline"
          >
            {name}
          </Link>
        </h3>
        <p className="text-detail break-words text-ink-muted">{about}</p>
        {facts}
      </div>
    </li>
  )
}

/** Where to go from a library routine: the ready-made plans that have it, and the routines like it. */
export function RelatedToRoutine({
  routine,
  librarySearch,
}: {
  routine: DefaultRoutine
  /** The filters of the library, so that going back from the next routine keeps them. */
  librarySearch: string
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const plans = plansWithRoutine(routine.id)
  const similar = useMemo(
    () =>
      similarRoutines(routine).map((item) => ({
        item,
        blocks: createRoutineFromDefault(item, language).blocks,
      })),
    [routine, language],
  )

  return (
    <>
      {plans.length > 0 ? (
        <RelatedList id="plans-with-routine" title={t('library.plansWithRoutine')}>
          {plans.map((plan) => (
            <RelatedRow
              key={plan.id}
              to={`/plans/library/${plan.id}`}
              figure={
                <span aria-hidden="true" className="flex size-12 shrink-0 rounded-xl bg-surface">
                  <ExerciseThumbnail catalogId={plan.figure} className="size-full" />
                </span>
              }
              name={localizedText(plan.name, language)}
              about={localizedText(plan.description, language)}
              facts={
                <p className="text-detail font-medium">
                  {timesAWeek(plan.dayCounts, t)} ·{' '}
                  {formatEstimate(libraryPlanLongestMinutes(plan) * 60)}
                </p>
              }
            />
          ))}
        </RelatedList>
      ) : null}

      <RelatedList id="similar-routines" title={t('library.similarRoutines')}>
        {similar.map(({ item, blocks }) => (
          <RelatedRow
            key={item.id}
            to={`/library/${item.id}`}
            state={{ librarySearch }}
            figure={<RoutineFigure routine={{ blocks }} className="size-12" />}
            name={localizedText(item.name, language)}
            about={localizedText(item.purpose, language)}
            facts={<RoutineStats routine={{ blocks }} withSets={false} />}
          />
        ))}
      </RelatedList>
    </>
  )
}
