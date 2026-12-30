import { useTranslation } from 'react-i18next'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import type { NextStep } from '@/lib/nextStep'
import { stageButton } from '@/lib/styles'
import { formatWeight } from '@/lib/units'

/** What to try this time and why, with one tap to take it and one to go back. */
export function NextStepRow({
  step,
  name,
  assisted,
  accepted,
  onAccept,
  onDecline,
}: {
  step: NextStep
  /** The exercise, to tell the buttons apart. */
  name: string
  /** The weight is help. */
  assisted: boolean
  accepted: boolean
  onAccept: () => void
  onDecline: () => void
}) {
  const { t } = useTranslation()
  const unit = useWeightUnit()

  const shown = [
    ...new Set(step.weights.flatMap((kg) => (kg ? [formatWeight(kg, unit)] : []))),
  ].join(' · ')
  const weight =
    shown &&
    t(assisted ? 'workout.nextStep.help' : 'workout.nextStep.weight', {
      weight: `${shown} ${unit}`,
    })
  const counts = step.reps ?? []
  const different = new Set(counts).size > 1 ? counts : counts.slice(0, 1)
  const reps = [
    ...different.slice(0, -1),
    t('workout.repCount', { count: different.at(-1) ?? 0 }),
  ].join(' · ')

  const { sets, reps: lastReps } = step.last
  const lastTime =
    step.reason === 'complete' && lastReps !== null
      ? t('workout.nextStep.allSets', { count: sets, reps: lastReps })
      : t(`workout.nextStep.reasons.${step.reason}`)
  // After a break, the break is the reason, wherever the last time was.
  const reason =
    step.elsewhere && step.reason !== 'break'
      ? t('workout.nextStep.elsewhere', { reason: lastTime })
      : lastTime
  const action =
    step.reason === 'break'
      ? t('workout.nextStep.afterBreak', { weight })
      : step.kind === 'reps' && weight
        ? t('workout.nextStep.repsAt', { reps, weight })
        : t(`workout.nextStep.${step.kind}`, { reps, weight })

  return (
    <div className="mt-2 flex items-center justify-between gap-3 rounded-lg bg-accent-soft px-3 py-2">
      <p className="min-w-0 text-sm display:text-xl">
        {reason}: <span className="font-semibold">{action}</span>
      </p>
      {step.kind === 'same' ? null : (
        <button
          type="button"
          onClick={accepted ? onDecline : onAccept}
          aria-label={t(accepted ? 'workout.nextStep.undoFor' : 'workout.nextStep.useFor', {
            name,
          })}
          className={`${stageButton} shrink-0 bg-surface-raised`}
        >
          {t(accepted ? 'workout.undoSet' : 'workout.useLast')}
        </button>
      )}
    </div>
  )
}
