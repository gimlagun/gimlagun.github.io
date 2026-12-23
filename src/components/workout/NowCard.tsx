import type { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { BlockTimer, EmomTimer } from '@/components/workout/BlockTimers'
import { ExerciseDetails, ExerciseSummaryList } from '@/components/workout/ExerciseInfo'
import { RoundCountdown, type RoundClock } from '@/components/workout/RoundCountdown'
import { SetFields } from '@/components/workout/SetFields'
import { exerciseLoadKind, exerciseName } from '@/lib/exerciseRef'
import { formatDuration } from '@/lib/format'
import { formatMetricValue } from '@/lib/metrics'
import type { PerformanceSource } from '@/lib/history'
import type { Exercise, RoundTimer, RoutineBlock, SetEntry, StoredTimer } from '@/lib/routines'
import { compactButton } from '@/lib/styles'
import { formatWeight } from '@/lib/units'
import type { WorkoutStep } from '@/lib/workout'

/** A round that runs on its own countdown: a timed circuit round, set or interval. */
export type TimedRound = {
  blockId: string
  /** Interval name, shown instead of exercises. */
  name?: string
  /** Empty for an interval, whose rounds belong to the block. */
  exercises: Exercise[]
  roundIndex: number
  totalRounds: number
  durationSeconds: number
  restAfterSeconds: number
  unitKey: 'workout.set' | 'workout.round'
}

/** The current step and everything needed to do it, apart from the main action. */
export function NowCard({
  headingRef,
  currentStep,
  currentBlock,
  currentExercise,
  entries,
  timer,
  pastPerformance,
  timedRound,
  workEndsAt,
  workRemaining,
  restEndsAt,
  roundTimer,
  roundsRunning,
  onChange,
  onStopWork,
  onStartWork,
  onTimerChange,
  onEmomRound,
  onUndoRound,
  onRoundClockChange,
  onRoundComplete,
}: {
  headingRef: Ref<HTMLParagraphElement>
  currentStep: WorkoutStep | undefined
  currentBlock: RoutineBlock | undefined
  currentExercise: Exercise | undefined
  entries: Record<string, SetEntry[]>
  /** Stored clock of the current block. */
  timer: StoredTimer | undefined
  pastPerformance: PerformanceSource[]
  timedRound: TimedRound | null
  workEndsAt: number | null
  workRemaining: number
  restEndsAt: number | null
  roundTimer: RoundTimer | null
  roundsRunning: boolean
  onChange: (step: WorkoutStep, patch: Partial<Pick<SetEntry, 'value' | 'weightKg'>>) => void
  onStopWork: () => void
  onStartWork: (step: WorkoutStep) => void
  onTimerChange: (blockId: string, timer: StoredTimer) => void
  onEmomRound: (blockId: string, roundIndex: number) => void
  onUndoRound: (blockId: string) => void
  onRoundClockChange: (round: TimedRound, clock: RoundClock) => void
  onRoundComplete: (round: TimedRound) => void
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const unit = useWeightUnit()
  const amrapRounds = currentBlock?.kind === 'amrap' ? (entries[currentBlock.id]?.length ?? 0) : 0
  const editable =
    currentStep &&
    !timedRound &&
    !currentStep.autoComplete &&
    !currentStep.amrap &&
    entries[currentStep.key]?.[currentStep.index]
  const warmup =
    currentBlock?.kind === 'sets' &&
    currentBlock.warmup.length > 0 &&
    !entries[currentBlock.exercise.id]?.some((entry) => entry.done)
      ? currentBlock.warmup
      : null

  return (
    <section
      aria-labelledby="focus-heading"
      className="flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 sm:p-5 lg:p-6"
    >
      <p
        id="focus-heading"
        className="text-[11px] font-medium tracking-wide text-ink-muted uppercase display:text-base"
      >
        {t('workout.now')}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p
          ref={headingRef}
          tabIndex={-1}
          aria-live="polite"
          className="text-lg font-semibold tracking-tight lg:text-2xl display:text-[4rem] display:leading-tight"
        >
          {timedRound
            ? `${timedRound.name ? `${timedRound.name} · ` : ''}${t(timedRound.unitKey)} ${timedRound.roundIndex + 1} / ${timedRound.totalRounds}`
            : (currentStep?.label ?? t('workout.allDone'))}
        </p>
        {workEndsAt !== null ? (
          <div className="flex items-center gap-2">
            <span className="font-mono text-2xl font-semibold tabular-nums display:text-[4rem]">
              {formatDuration(workRemaining)}
            </span>
            <button type="button" onClick={onStopWork} className={compactButton}>
              {t('workout.stopTimer')}
            </button>
          </div>
        ) : currentStep?.timerCapable && !timedRound ? (
          <button type="button" onClick={() => onStartWork(currentStep)} className={compactButton}>
            {t('workout.startTimer')}{' '}
            {formatDuration(
              entries[currentStep.key]?.[currentStep.index]?.value ?? currentStep.targetValue,
            )}
          </button>
        ) : null}
      </div>

      {warmup && currentBlock?.kind === 'sets' ? (
        <p className="text-sm text-ink-muted">
          <span className="font-medium">{t('workout.warmup')}:</span>{' '}
          {warmup
            .map(
              (set) =>
                `${formatMetricValue(currentBlock.exercise.target.metric, set.value)}${
                  set.weightKg !== null ? ` × ${formatWeight(set.weightKg, unit)} ${unit}` : ''
                }`,
            )
            .join(' · ')}
        </p>
      ) : null}

      {editable ? (
        <SetFields
          context={t('workout.now')}
          metric={currentStep.metric}
          entry={editable}
          loadKind={currentExercise ? exerciseLoadKind(currentExercise.ref) : undefined}
          showWeight={currentBlock?.kind !== 'interval'}
          large
          onChange={(patch) => onChange(currentStep, patch)}
        />
      ) : null}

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

      {timedRound && timedRound.exercises.length > 0 && timedRound.restAfterSeconds === 0 ? (
        <p className="text-sm text-ink-muted display:text-2xl">{t('workout.ownPace')}</p>
      ) : null}

      {currentBlock?.kind === 'interval' && !timedRound ? (
        <BlockTimer
          key={currentBlock.id}
          countUp
          startedAt={timer?.startedAt ?? null}
          elapsedBase={timer?.elapsed ?? 0}
          onChange={(next) => onTimerChange(currentBlock.id, next)}
        />
      ) : null}

      {currentBlock?.kind === 'amrap' ? (
        <>
          <BlockTimer
            key={currentBlock.id}
            seconds={currentBlock.durationSeconds}
            startedAt={timer?.startedAt ?? null}
            elapsedBase={timer?.elapsed ?? 0}
            onChange={(next) => onTimerChange(currentBlock.id, next)}
            onComplete={() =>
              onTimerChange(currentBlock.id, {
                startedAt: null,
                elapsed: currentBlock.durationSeconds,
              })
            }
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-lg font-semibold tabular-nums display:text-[4rem]">
              {t('workout.roundsDone')}: {amrapRounds}
            </p>
            {amrapRounds > 0 ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onUndoRound(currentBlock.id)}
                  className={compactButton}
                >
                  {t('workout.undoRound')}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onTimerChange(currentBlock.id, {
                      startedAt: null,
                      elapsed: currentBlock.durationSeconds,
                    })
                  }
                  className={compactButton}
                >
                  {t('workout.endAmrap')}
                </button>
              </div>
            ) : null}
          </div>
        </>
      ) : null}

      {currentBlock?.kind === 'emom' ? (
        <EmomTimer
          key={currentBlock.id}
          everySeconds={currentBlock.everySeconds}
          rounds={currentBlock.rounds}
          roundsDone={(entries[currentBlock.id] ?? []).filter((entry) => entry.done).length}
          startedAt={timer?.startedAt ?? null}
          elapsedBase={timer?.elapsed ?? 0}
          onChange={(next) => onTimerChange(currentBlock.id, next)}
          onRoundComplete={(roundIndex) => onEmomRound(currentBlock.id, roundIndex)}
        />
      ) : null}

      {timedRound && timedRound.exercises.length > 0 ? (
        <ul className="flex flex-col gap-3 text-sm display:text-2xl">
          {timedRound.exercises.map((exercise) => (
            <li key={exercise.id}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-medium">{exerciseName(exercise.ref, language)}</span>
                <span className="text-ink-muted">
                  {formatMetricValue(exercise.target.metric, exercise.target.value)}
                  {exercise.perSide ? ` · ${t('routines.perSide')}` : ''}
                  {exercise.target.weightKg !== null
                    ? ` · ${formatWeight(exercise.target.weightKg, unit)} ${unit}`
                    : ''}
                </span>
              </div>
              <ExerciseDetails exercise={exercise} />
            </li>
          ))}
        </ul>
      ) : currentBlock?.kind === 'amrap' || currentBlock?.kind === 'emom' ? (
        <ExerciseSummaryList exercises={currentBlock.exercises} pastPerformance={pastPerformance} />
      ) : currentExercise ? (
        <ExerciseDetails exercise={currentExercise} />
      ) : null}
    </section>
  )
}
