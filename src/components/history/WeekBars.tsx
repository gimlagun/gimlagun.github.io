import { useTranslation } from 'react-i18next'
import { formatDateKey, formatNumber } from '@/lib/locale'
import type { WeekWorkouts } from '@/lib/progressSummary'

/** The scale holds at least this many workouts, so that a single one does not fill the height. */
const MIN_SCALE = 3

/** Workouts of the last weeks, this one last. A week without any is a gap and nothing else. */
export function WeekBars({ weeks }: { weeks: WeekWorkouts[] }) {
  const { t } = useTranslation()
  const scale = Math.max(MIN_SCALE, ...weeks.map(({ workouts }) => workouts))
  const last = weeks.length - 1

  return (
    <section aria-labelledby="workouts-per-week" className="flex flex-col gap-3">
      <h2 id="workouts-per-week" className="text-heading font-semibold tracking-tight">
        {t('progress.workoutsPerWeek')}
      </h2>
      <div className="w-fit max-w-full">
        <div aria-hidden="true" className="flex items-end border-b border-line-strong">
          {weeks.map(({ monday, workouts }, index) => (
            <div
              key={monday}
              className="flex w-14 min-w-0 shrink grow flex-col items-center gap-1 px-1 text-xs font-medium tabular-nums"
            >
              {workouts > 0 ? (
                <>
                  {formatNumber(workouts)}
                  <div
                    className={`w-full rounded-t ${index === last ? 'bg-effort' : 'bg-line-strong'}`}
                    style={{ height: `${(workouts / scale) * 3}rem` }}
                  />
                </>
              ) : null}
            </div>
          ))}
        </div>
        <div
          aria-hidden="true"
          className="mt-1 flex justify-between gap-3 text-xs whitespace-nowrap text-ink-muted"
        >
          <span>{formatDateKey(weeks[0]?.monday ?? '', { day: 'numeric', month: 'short' })}</span>
          <span>{t('progress.thisWeek')}</span>
        </div>
      </div>
      <ol className="sr-only">
        {weeks.map(({ monday, workouts }, index) =>
          workouts > 0 ? (
            <li key={monday}>
              {t('progress.weekWorkouts', {
                count: workouts,
                week:
                  index === last
                    ? t('progress.thisWeek')
                    : t('progress.weekOf', {
                        date: formatDateKey(monday, { day: 'numeric', month: 'long' }),
                      }),
              })}
            </li>
          ) : null,
        )}
      </ol>
    </section>
  )
}
