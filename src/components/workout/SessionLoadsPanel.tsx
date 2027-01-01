import { useState, type Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { Disclosure } from '@/components/Disclosure'
import { NextStepRow } from '@/components/workout/NextStepRow'
import { StepperField } from '@/components/workout/SetFields'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import {
  exerciseLoadKind,
  exerciseName,
  exerciseTakesWeight,
  loadLabelKeys,
} from '@/lib/exerciseRef'
import type { Exercise } from '@/lib/blockModel'
import { targetForRound } from '@/lib/blockHelpers'
import { formatAmount } from '@/lib/metrics'
import type { NextStep } from '@/lib/nextStep'
import { compactButton, stageButton } from '@/lib/styles'
import { formatWeight, toDisplayWeight, toKilograms } from '@/lib/units'
import { weightInputMax, weightInputStep } from '@/lib/weightInput'

/** One weight field per exercise, applied to every set of this session. Takes the whole panel. */
export function SessionLoadsPanel({
  exercises,
  lastLoads,
  suggestions,
  isAccepted,
  onAccept,
  onDecline,
  headingRef,
  onClose,
  onChange,
}: {
  exercises: Exercise[]
  /** Heaviest weight of the previous time, per exercise id. */
  lastLoads: Record<string, number>
  /** What to try this time, per exercise id. */
  suggestions: Record<string, NextStep>
  isAccepted: (exerciseId: string, step: NextStep) => boolean
  onAccept: (exerciseId: string, step: NextStep) => void
  onDecline: (exerciseId: string, step: NextStep) => void
  headingRef: Ref<HTMLHeadingElement>
  onClose: () => void
  onChange: (exerciseId: string, weightKg: number | null) => void
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const unit = useWeightUnit()

  // Bodyweight exercises that nobody loads are closed below the others. Decided once: a weight
  // typed there must not move its field to the other list.
  const [optionalIds] = useState(
    () =>
      new Set(
        exercises
          .filter(
            ({ id, ref, targets }) =>
              exerciseLoadKind(ref) === 'bodyweight' &&
              targets.every(({ weightKg }) => weightKg === null) &&
              suggestions[id] === undefined,
          )
          .map(({ id }) => id),
      ),
  )
  const main = exercises.filter(({ id }) => !optionalIds.has(id))
  const optional = exercises.filter(({ id }) => optionalIds.has(id))

  function loadRow(exercise: Exercise) {
    const name = exerciseName(exercise.ref, language)
    // One field per exercise: its first target. The sets that had the same weight follow.
    const target = targetForRound(exercise, 0)
    const suggestion = suggestions[exercise.id]
    const accepted = suggestion !== undefined && isAccepted(exercise.id, suggestion)
    const weightLabel = t(loadLabelKeys[exerciseLoadKind(exercise.ref)], { unit })

    return (
      <li key={exercise.id} className="py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-base leading-tight font-medium roomy:text-lg display:text-3xl">
              {name}
            </p>
            <p className="text-sm text-ink-muted display:text-xl">
              {target.metric === 'reps' && typeof target.value === 'number'
                ? t('workout.repCount', { count: target.value })
                : target.value === null && target.metric === 'reps'
                  ? t('workout.openTarget')
                  : formatAmount(target.metric, target.value)}
              {exercise.sides !== 'together' ? ` (${t('routines.perSide')})` : ''}
            </p>
            {lastLoads[exercise.id] !== undefined ? (
              <p className="flex flex-wrap items-center gap-x-2 text-sm font-medium display:text-xl">
                {t('workout.lastTime')} {formatWeight(lastLoads[exercise.id] ?? null, unit)} {unit}
                {lastLoads[exercise.id] !== target.weightKg && !accepted ? (
                  <button
                    type="button"
                    onClick={() => onChange(exercise.id, lastLoads[exercise.id] ?? null)}
                    aria-label={t('workout.useLastFor', { name })}
                    className={compactButton}
                  >
                    {t('workout.useLast')}
                  </button>
                ) : null}
              </p>
            ) : null}
          </div>
          {exerciseTakesWeight(exercise.ref, target.weightKg) ? (
            <div className="flex w-40 shrink-0 roomy:w-56 display:w-80">
              <StepperField
                label={weightLabel}
                name={`${name} · ${t('workout.loads')} · ${weightLabel}`}
                value={toDisplayWeight(target.weightKg, unit)}
                step={weightInputStep(exercise.ref, unit)}
                max={weightInputMax(unit)}
                onChange={(next) =>
                  onChange(exercise.id, next === null ? null : (toKilograms(next, unit) ?? 0))
                }
              />
            </div>
          ) : null}
        </div>
        {suggestion ? (
          <NextStepRow
            step={suggestion}
            name={name}
            assisted={exerciseLoadKind(exercise.ref) === 'assistance'}
            accepted={accepted}
            onAccept={() => onAccept(exercise.id, suggestion)}
            onDecline={() => onDecline(exercise.id, suggestion)}
          />
        ) : null}
      </li>
    )
  }

  return (
    <section
      aria-labelledby="loads-heading"
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 display:px-8"
    >
      <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between gap-3 bg-surface px-4 py-2 display:-mx-8 display:px-8">
        <h2
          ref={headingRef}
          tabIndex={-1}
          id="loads-heading"
          className="min-w-0 truncate text-lg font-semibold tracking-tight outline-none display:text-3xl"
        >
          {t('workout.loads')}
        </h2>
        <button type="button" onClick={onClose} className={`${stageButton} shrink-0`}>
          {t('workout.closeLoads')}
        </button>
      </div>
      <p className="text-sm text-ink-muted roomy:text-base display:text-xl">
        {t('workout.loadsHint')}
      </p>

      {main.length > 0 ? (
        <ul className="mt-2 flex flex-col divide-y divide-line">{main.map(loadRow)}</ul>
      ) : null}
      {optional.length > 0 ? (
        <Disclosure
          open={main.length === 0}
          summaryClassName="min-h-11 text-base font-medium roomy:min-h-12 roomy:text-lg display:min-h-16 display:text-2xl"
          className="mt-2 border-t border-line"
          summary={<>{t('workout.optionalLoads')}</>}
        >
          <ul className="flex flex-col divide-y divide-line">{optional.map(loadRow)}</ul>
        </Disclosure>
      ) : null}
    </section>
  )
}
