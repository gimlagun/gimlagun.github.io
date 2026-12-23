import { useTranslation } from 'react-i18next'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { ExerciseDetails } from '@/components/workout/ExerciseInfo'
import { RoundCountdown, type RoundClock } from '@/components/workout/RoundCountdown'
import { exerciseName } from '@/lib/exerciseRef'
import { formatDuration } from '@/lib/format'
import { formatMetricValue } from '@/lib/metrics'
import type { Exercise, RoundTimer } from '@/lib/routines'
import { compactButton, compactPrimaryButton } from '@/lib/styles'
import { formatWeight } from '@/lib/units'
import type { WorkoutStep } from '@/lib/workout'

/** A block round that runs on its own countdown: a timed circuit round or a timed set. */
export type TimedRound = {
  blockId: string
  exercises: Exercise[]
  roundIndex: number
  totalRounds: number
  durationSeconds: number
  restAfterSeconds: number
  unitKey: 'workout.set' | 'workout.round'
}

/** The current step and the controls that go with it. */
export function NowCard({
  currentStep,
  currentExercise,
  timedRound,
  hasAmrap,
  workEndsAt,
  workRemaining,
  restEndsAt,
  roundTimer,
  roundsRunning,
  onStopWork,
  onStartWork,
  onDone,
  onRoundClockChange,
  onRoundComplete,
}: {
  currentStep: WorkoutStep | undefined
  currentExercise: Exercise | undefined
  timedRound: TimedRound | null
  hasAmrap: boolean
  workEndsAt: number | null
  workRemaining: number
  restEndsAt: number | null
  roundTimer: RoundTimer | null
  roundsRunning: boolean
  onStopWork: () => void
  onStartWork: (step: WorkoutStep) => void
  onDone: (step: WorkoutStep) => void
  onRoundClockChange: (round: TimedRound, clock: RoundClock) => void
  onRoundComplete: (round: TimedRound) => void
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const unit = useWeightUnit()

  return (
    <section
      aria-labelledby="focus-heading"
      className="flex flex-col gap-2 rounded-2xl border border-line bg-surface-raised p-4 sm:p-5 lg:gap-3 lg:p-6"
    >
      <p
        id="focus-heading"
        className="text-[11px] font-medium tracking-wide text-ink-muted uppercase"
      >
        {t('workout.now')}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-lg font-semibold tracking-tight lg:text-2xl">
          {timedRound
            ? `${t(timedRound.unitKey)} ${timedRound.roundIndex + 1} / ${timedRound.totalRounds}`
            : (currentStep?.label ?? (hasAmrap ? t('workout.amrap') : t('workout.allDone')))}
        </p>
        <div className="flex items-center gap-2">
          {workEndsAt !== null ? (
            <>
              <span className="font-mono text-2xl font-semibold tabular-nums">
                {formatDuration(workRemaining)}
              </span>
              <button type="button" onClick={onStopWork} className={compactButton}>
                {t('workout.stopTimer')}
              </button>
            </>
          ) : currentStep?.timerCapable && !timedRound ? (
            <button
              type="button"
              onClick={() => onStartWork(currentStep)}
              className={compactButton}
            >
              {t('workout.startTimer')} {formatDuration(currentStep.targetValue)}
            </button>
          ) : null}
          {currentStep && !timedRound && !currentStep.autoComplete ? (
            <button
              type="button"
              onClick={() => onDone(currentStep)}
              className={compactPrimaryButton}
            >
              {t('workout.markDone')}
            </button>
          ) : null}
        </div>
      </div>
      {timedRound && restEndsAt === null ? (
        <RoundCountdown
          key={`${timedRound.blockId}-${timedRound.roundIndex}`}
          seconds={timedRound.durationSeconds}
          clock={
            roundTimer &&
            roundTimer.blockId === timedRound.blockId &&
            roundTimer.roundIndex === timedRound.roundIndex
              ? roundTimer
              : null
          }
          autoStart={roundsRunning && timedRound.roundIndex > 0}
          onClockChange={(clock) => onRoundClockChange(timedRound, clock)}
          onComplete={() => onRoundComplete(timedRound)}
        />
      ) : null}
      {timedRound ? (
        <ul className="flex flex-col gap-3 text-sm">
          {timedRound.exercises.map((exercise) => {
            const name = exerciseName(exercise.ref, language)
            return (
              <li key={exercise.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-medium">{name}</span>
                  <span className="text-ink-muted">
                    {formatMetricValue(exercise.target.metric, exercise.target.value)}
                    {exercise.target.weightKg !== null
                      ? ` · ${formatWeight(exercise.target.weightKg, unit)} ${unit}`
                      : ''}
                  </span>
                </div>
                <ExerciseDetails exercise={exercise} />
              </li>
            )
          })}
        </ul>
      ) : currentStep ? (
        <>
          <p className="text-xs text-ink-muted">
            {formatMetricValue(currentStep.metric, currentStep.targetValue)}
            {currentStep.weightKg !== null
              ? ` · ${formatWeight(currentStep.weightKg, unit)} ${unit}`
              : ''}
          </p>
          {currentExercise ? <ExerciseDetails exercise={currentExercise} /> : null}
        </>
      ) : null}
    </section>
  )
}
