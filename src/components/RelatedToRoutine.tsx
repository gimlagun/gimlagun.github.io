import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { DefaultRoutine } from '@/data/defaultRoutines'
import { plansWithRoutine, similarRoutines } from '@/data/relatedRoutines'
import { sportPagePath } from '@/data/sportsWithRoutines'
import { textLink } from '@/lib/styles'
import { PlanRows, RoutineRows } from './RelatedList'

/** Where to go from a library routine: the ready-made plans that have it, the routines like it, and the pages of its sports. */
export function RelatedToRoutine({
  routine,
  librarySearch,
}: {
  routine: DefaultRoutine
  /** The filters of the library, so that going back from the next routine keeps them. */
  librarySearch: string
}) {
  const { t } = useTranslation()
  const plans = plansWithRoutine(routine.id)
  const similar = useMemo(() => similarRoutines(routine), [routine])
  const sports = routine.sports.flatMap((sport) => {
    const path = sportPagePath(sport)
    return path ? [{ sport, path }] : []
  })

  return (
    <>
      {plans.length > 0 ? (
        <PlanRows id="plans-with-routine" title={t('library.plansWithRoutine')} plans={plans} />
      ) : null}

      <RoutineRows
        id="similar-routines"
        title={t('library.similarRoutines')}
        routines={similar}
        librarySearch={librarySearch}
      />

      {sports.length > 0 ? (
        <section aria-labelledby="sports-of-routine">
          <h2 id="sports-of-routine" className="text-heading font-semibold tracking-tight">
            {t('library.trainingBySport')}
          </h2>
          <ul className="flex flex-wrap gap-x-5">
            {sports.map(({ sport, path }) => (
              <li key={sport}>
                <Link to={path} className={textLink}>
                  {t(`catalog.sports.${sport}`)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  )
}
