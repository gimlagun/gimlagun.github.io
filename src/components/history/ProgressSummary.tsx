import { useMemo } from 'react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { WeeklyVolume } from '@/components/WeeklyVolume'
import { WeekBars } from './WeekBars'
import { useToday } from '@/hooks/useToday'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { exercisePath } from '@/lib/exercisePath'
import { resultName } from '@/lib/exerciseRef'
import { formatTotalTime } from '@/lib/format'
import type { RecentRecord } from '@/lib/improvements'
import { formatDate, formatNumber } from '@/lib/locale'
import type { LoggedResult } from '@/lib/loggedResults'
import { formatMetricValue } from '@/lib/metrics'
import { progressSummary } from '@/lib/progressSummary'
import type { WorkoutSession } from '@/lib/routines'
import { toDisplayWeight, type WeightUnit } from '@/lib/units'

function recordText({ record }: RecentRecord, t: TFunction, unit: WeightUnit): string {
  if (record.kind === 'recordAmount') {
    return record.metric === 'reps'
      ? t('workout.repCount', { count: record.amount })
      : formatMetricValue(record.metric, record.amount)
  }

  const kg = record.weightKg
  const weight = `${formatNumber(toDisplayWeight(kg, unit) ?? kg, { maximumFractionDigits: 1 })} ${unit}`
  switch (record.kind) {
    case 'recordWeight':
      return weight
    case 'recordHelp':
      return t('workout.nextStep.help', { weight })
    case 'recordMax':
      return `${t('progress.estimatedOneRepMax')} ${weight}`
  }
}

/** The top of Progress: the last weeks, this one and the latest records. Nothing at all when all are empty. */
export function ProgressSummary({
  sessions,
  loggedResults,
}: {
  sessions: WorkoutSession[]
  loggedResults: LoggedResult[]
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const unit = useWeightUnit()
  const today = useToday()
  const summary = useMemo(
    () => progressSummary(sessions, loggedResults, today),
    [sessions, loggedResults, today],
  )

  if (!summary) {
    return null
  }

  const { weeks, workouts, totalSeconds, volume, records } = summary
  const trainedThisWeek = workouts > 0 || volume.length > 0
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
      {weeks.length > 0 || trainedThisWeek ? (
        <div className="flex min-w-0 flex-1 flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
          {weeks.length > 0 ? <WeekBars weeks={weeks} /> : null}
          {trainedThisWeek ? (
            <section aria-labelledby="this-week" className="flex flex-col gap-4">
              <h2 id="this-week" className="text-heading font-semibold tracking-tight">
                {t('progress.thisWeek')}
              </h2>
              {workouts > 0 ? (
                <dl className="flex flex-wrap gap-x-8 gap-y-2">
                  <div>
                    <dt className="text-detail font-medium text-ink-muted">
                      {t('history.workouts')}
                    </dt>
                    <dd className="text-heading font-semibold tabular-nums">
                      {formatNumber(workouts)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-detail font-medium text-ink-muted">{t('history.time')}</dt>
                    <dd className="text-heading font-semibold tabular-nums">
                      {formatTotalTime(totalSeconds)}
                    </dd>
                  </div>
                </dl>
              ) : null}
              <WeeklyVolume volume={volume} folded />
            </section>
          ) : null}
        </div>
      ) : null}
      {records.length > 0 ? (
        <section
          aria-labelledby="recent-records"
          className="flex min-w-0 flex-1 flex-col gap-3 rounded-2xl bg-effort-soft p-5 sm:p-6"
        >
          <h2 id="recent-records" className="text-heading font-semibold tracking-tight">
            {t('progress.recentRecords')}
          </h2>
          <ul className="flex flex-col gap-2 text-detail">
            {records.map((item) => (
              <li
                key={item.record.key}
                className="flex flex-wrap items-baseline justify-between gap-x-3"
              >
                <span className="min-w-0 break-words">
                  <Link
                    to={exercisePath(item.record.key)}
                    className="font-semibold underline decoration-line-strong underline-offset-4 hover:decoration-current"
                  >
                    {resultName(item.record.key, item.record.name, language)}
                  </Link>{' '}
                  · {recordText(item, t, unit)}
                </span>
                <span className="text-detail text-ink-muted">
                  {formatDate(item.finishedAt, { day: 'numeric', month: 'short' })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
