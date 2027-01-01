import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { exercisePath } from '@/lib/exercisePath'
import { sessionImprovements, type EarlierResults, type Improvement } from '@/lib/improvements'
import { formatNumber } from '@/lib/locale'
import { formatMetricValue } from '@/lib/metrics'
import type { Metric, WorkoutSession } from '@/lib/routines'
import { toDisplayWeight, type WeightUnit } from '@/lib/units'

function improvementText(item: Improvement, t: TFunction, unit: WeightUnit): string {
  const load = (kg: number) =>
    `${formatNumber(toDisplayWeight(kg, unit) ?? kg, { maximumFractionDigits: 1 })} ${unit}`
  const amountOf = (metric: Metric, value: number) =>
    metric === 'reps' ? t('workout.repCount', { count: value }) : formatMetricValue(metric, value)

  switch (item.kind) {
    case 'recordWeight':
    case 'recordHelp':
    case 'recordMax':
      return t(`workout.improved.${item.kind}`, { weight: load(item.weightKg) })
    case 'recordAmount':
      return t('workout.improved.recordAmount', { amount: amountOf(item.metric, item.amount) })
    case 'weight':
    case 'help':
      return t(`workout.improved.${item.kind}`, {
        weight: load(item.weightKg),
        change: load(item.changeKg),
      })
    case 'amount': {
      const text = t(item.perSide ? 'workout.improved.amountPerSide' : 'workout.improved.amount', {
        amount: amountOf(item.metric, item.change),
      })
      if (item.weightKg === null) {
        return text
      }

      const weight = load(item.weightKg)
      return `${text} (${item.assisted ? t('workout.nextStep.help', { weight }) : weight})`
    }
  }
}

/** On the finish screen: up to three things that went better. Nothing at all when none did. */
export function ImprovementsList({
  session,
  earlier,
}: {
  session: WorkoutSession
  earlier: EarlierResults[]
}) {
  const { t } = useTranslation()
  const unit = useWeightUnit()
  const improvements = sessionImprovements(session, earlier)

  if (improvements.length === 0) {
    return null
  }

  return (
    <section
      aria-labelledby="improvements"
      className="flex w-full flex-col gap-2 rounded-2xl bg-effort-soft p-4"
    >
      <h2 id="improvements" className="text-heading font-semibold tracking-tight">
        {t('workout.improved.title')}
      </h2>
      <ul className="flex flex-col gap-1.5 text-reading">
        {improvements.map((item) => (
          <li key={item.key} className="break-words">
            <Link
              to={exercisePath(item.key)}
              className="font-semibold underline decoration-line-strong underline-offset-4 hover:decoration-current"
            >
              {item.name}
            </Link>{' '}
            ·{' '}
            <span
              className={item.kind.startsWith('record') ? 'font-semibold text-effort-strong' : ''}
            >
              {improvementText(item, t, unit)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
