import type { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { useNow } from '@/hooks/useNow'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { BlockTimer, EmomTimer } from '@/components/workout/BlockTimers'
import { ExerciseDetails, ExerciseSummaryList } from '@/components/workout/ExerciseInfo'
import { RoundCountdown } from '@/components/workout/RoundCountdown'
import { SetFields } from '@/components/workout/SetFields'
import { exerciseLoadKind, exerciseName, exerciseTakesWeight } from '@/lib/exerciseRef'
import { formatDuration } from '@/lib/format'
import { formatMetricValue } from '@/lib/metrics'
import type { PerformanceSource } from '@/lib/history'
import type { RoundPhase } from '@/lib/roundPhases'
import { lastBlockTime } from '@/lib/blockTimes'
import type {
  ActiveWorkout,
  Exercise,
  RoutineBlock,
  SetEntry,
  WorkoutSession,
} from '@/lib/routines'
import { compactButton, iconButton } from '@/lib/styles'
import { formatWeight } from '@/lib/units'
import type { WorkoutStep } from '@/lib/workout'
import { activityRemaining } from '@/lib/workoutClock'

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
  /** Exercises called out by the clock; null when the round runs at the user's pace. */
  phases: RoundPhase[] | null
}

/** The AMRAP that just ended, whose rounds can be set now that the hands are free. */
export type EndedAmrap = { blockId: string; rounds: number }

/** What the Now card can ask of the workout; each one is an action of the user. */
export type NowActions = {
  startHold: (step: WorkoutStep) => void
  cancelHold: () => void
  startBlock: (blockId: string) => void
  resetBlock: (blockId: string) => void
  startRound: (round: TimedRound) => void
  restartRound: (round: TimedRound) => void
  addRound: (blockId: string) => void
  undoRound: (blockId: string) => void
  endAmrap: (blockId: string) => void
}

/** The current step and everything needed to do it, apart from the main action. */
export function NowCard({
  headingRef,
  workout,
  paused,
  currentStep,
  currentBlock,
  currentExercise,
  pastPerformance,
  pastSessions,
  timedRound,
  equipment,
  endedAmrap,
  onDoLater,
  moved,
  onUndoMoved,
  onChange,
  actions,
}: {
  headingRef: Ref<HTMLParagraphElement>
  workout: ActiveWorkout
  /** The clocks are stopped. */
  paused: boolean
  currentStep: WorkoutStep | undefined
  currentBlock: RoutineBlock | undefined
  currentExercise: Exercise | undefined
  pastPerformance: PerformanceSource[]
  /** Finished sessions, read once when the workout opened. */
  pastSessions: WorkoutSession[]
  timedRound: TimedRound | null
  /** Names of what to set up while the block waits for Start; empty otherwise. */
  equipment: string[]
  endedAmrap: EndedAmrap | null
  /** Leaves this block for the end of the session; null when that is not offered. */
  onDoLater: (() => void) | null
  /** A block was just moved to the end, and that can still be taken back. */
  moved: boolean
  onUndoMoved: () => void
  onChange: (step: WorkoutStep, patch: Partial<Pick<SetEntry, 'value' | 'weightKg'>>) => void
  actions: NowActions
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const unit = useWeightUnit()
  const now = useNow()
  const { entries, activity } = workout
  const waiting = activity?.kind === 'rest' || activity?.kind === 'ready'
  const hold =
    activity?.kind === 'hold' &&
    currentStep !== undefined &&
    activity.key === currentStep.key &&
    activity.index === currentStep.index
      ? Math.ceil(activityRemaining(workout, now) ?? 0)
      : null
  const amrapRounds = currentBlock?.kind === 'amrap' ? (entries[currentBlock.id]?.length ?? 0) : 0
  // Done as one list against the clock, so it has no current set.
  const listBlock =
    currentBlock?.kind === 'ladder' || currentBlock?.kind === 'forTime' ? currentBlock : null
  const lastTime = listBlock ? lastBlockTime(pastSessions, workout.routine.id, listBlock) : null
  const editable =
    currentStep &&
    !timedRound &&
    !listBlock &&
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
      {paused ? (
        <p className="text-lg font-semibold text-accent display:text-[4rem] display:leading-tight">
          {t('workout.paused')}
        </p>
      ) : null}
      {endedAmrap ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-3">
          <p className="text-sm font-medium display:text-2xl">{t('workout.amrapRounds')}</p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => actions.undoRound(endedAmrap.blockId)}
              disabled={endedAmrap.rounds === 0}
              aria-label={`${t('workout.amrap')} · ${t('workout.less')}`}
              className={iconButton}
            >
              −
            </button>
            <output className="min-w-6 text-center text-lg font-semibold tabular-nums">
              {endedAmrap.rounds}
            </output>
            <button
              type="button"
              onClick={() => actions.addRound(endedAmrap.blockId)}
              aria-label={`${t('workout.amrap')} · ${t('workout.more')}`}
              className={iconButton}
            >
              +
            </button>
          </div>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p
          ref={headingRef}
          tabIndex={-1}
          aria-live="polite"
          className="text-lg font-semibold tracking-tight lg:text-2xl display:text-[4rem] display:leading-tight"
        >
          {timedRound
            ? `${timedRound.name ? `${timedRound.name} · ` : ''}${t(timedRound.unitKey)} ${timedRound.roundIndex + 1} / ${timedRound.totalRounds}`
            : listBlock
              ? t(`workout.${listBlock.kind}`)
              : (currentStep?.label ?? t('workout.allDone'))}
        </p>
        {hold !== null ? (
          <div className="flex items-center gap-2">
            <span className="font-mono text-2xl font-semibold tabular-nums display:text-[4rem]">
              {formatDuration(hold)}
            </span>
            <button type="button" onClick={actions.cancelHold} className={compactButton}>
              {t('workout.stopTimer')}
            </button>
          </div>
        ) : currentStep?.timerCapable && !timedRound && !listBlock ? (
          <button
            type="button"
            onClick={() => actions.startHold(currentStep)}
            className={compactButton}
          >
            {t('workout.startTimer')}{' '}
            {formatDuration(
              entries[currentStep.key]?.[currentStep.index]?.value ?? currentStep.targetValue,
            )}
          </button>
        ) : null}
      </div>

      {activity?.kind === 'ready' ? (
        <p className="text-lg font-semibold text-accent display:text-[4rem] display:leading-tight">
          {t('workout.getReady')}
        </p>
      ) : null}

      {equipment.length > 0 || onDoLater ? (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          {equipment.length > 0 ? (
            <p className="min-w-0 flex-1 text-sm font-medium display:text-2xl">
              {t('workout.setUp', { items: equipment.join(', ') })}
            </p>
          ) : null}
          {onDoLater ? (
            <button
              type="button"
              onClick={onDoLater}
              className={`${compactButton} ml-auto shrink-0 text-ink-muted`}
            >
              {t('workout.doLater')}
            </button>
          ) : null}
        </div>
      ) : null}

      {moved ? (
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-ink-muted display:text-2xl">
          {t('workout.laterMoved')} ·
          <button
            type="button"
            onClick={onUndoMoved}
            className="inline-flex min-h-11 items-center rounded-lg px-1 font-medium text-accent underline underline-offset-4"
          >
            {t('workout.undoSet')}
          </button>
        </p>
      ) : null}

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
          showWeight={
            currentBlock?.kind !== 'interval' &&
            (!currentExercise || exerciseTakesWeight(currentExercise.ref, editable.weightKg))
          }
          large
          onChange={(patch) => onChange(currentStep, patch)}
        />
      ) : null}

      {timedRound && !waiting ? (
        <RoundCountdown
          key={`${timedRound.blockId}-${timedRound.roundIndex}`}
          workout={workout}
          blockId={timedRound.blockId}
          roundIndex={timedRound.roundIndex}
          seconds={timedRound.durationSeconds}
          phases={timedRound.phases}
          onStart={() => actions.startRound(timedRound)}
          onRestart={() => actions.restartRound(timedRound)}
        />
      ) : null}

      {timedRound &&
      !timedRound.phases &&
      timedRound.exercises.length > 0 &&
      timedRound.restAfterSeconds === 0 &&
      timedRound.totalRounds > 1 ? (
        <p className="text-sm text-ink-muted display:text-2xl">{t('workout.ownPace')}</p>
      ) : null}

      {currentBlock?.kind === 'interval' && !timedRound ? (
        <BlockTimer
          key={currentBlock.id}
          workout={workout}
          blockId={currentBlock.id}
          countUp
          onStart={() => actions.startBlock(currentBlock.id)}
          onReset={() => actions.resetBlock(currentBlock.id)}
        />
      ) : null}

      {listBlock ? (
        <>
          <p className="text-sm text-ink-muted display:text-2xl">{t('workout.wholeList')}</p>
          <BlockTimer
            key={listBlock.id}
            workout={workout}
            blockId={listBlock.id}
            countUp
            seconds={listBlock.kind === 'forTime' ? (listBlock.timeCapSeconds ?? 0) : 0}
            onStart={() => actions.startBlock(listBlock.id)}
            onReset={() => actions.resetBlock(listBlock.id)}
          />
          {lastTime !== null ? (
            <p className="text-sm text-ink-muted display:text-2xl">
              {t('workout.lastTime')}{' '}
              <span className="font-mono tabular-nums">{formatDuration(lastTime)}</span>
            </p>
          ) : null}
          <p className="text-lg font-semibold tabular-nums display:text-[4rem]">
            {listBlock.kind === 'ladder'
              ? listBlock.scheme.join(' · ')
              : [
                  `${t('workout.roundsDone')}: ${listBlock.rounds}`,
                  listBlock.timeCapSeconds
                    ? `${t('workout.timeCap')}: ${formatDuration(listBlock.timeCapSeconds)}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
          </p>
          <ExerciseSummaryList
            exercises={listBlock.exercises}
            pastPerformance={pastPerformance}
            hideValue={listBlock.kind === 'ladder'}
          />
        </>
      ) : null}

      {currentBlock?.kind === 'amrap' ? (
        <>
          <BlockTimer
            key={currentBlock.id}
            workout={workout}
            blockId={currentBlock.id}
            seconds={currentBlock.durationSeconds}
            onStart={() => actions.startBlock(currentBlock.id)}
            onReset={() => actions.resetBlock(currentBlock.id)}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-lg font-semibold tabular-nums display:text-[4rem]">
              {t('workout.roundsDone')}: {amrapRounds}
            </p>
            {amrapRounds > 0 ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => actions.undoRound(currentBlock.id)}
                  className={compactButton}
                >
                  {t('workout.undoRound')}
                </button>
                <button
                  type="button"
                  onClick={() => actions.endAmrap(currentBlock.id)}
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
          workout={workout}
          blockId={currentBlock.id}
          everySeconds={currentBlock.everySeconds}
          rounds={currentBlock.rounds}
          onStart={() => actions.startBlock(currentBlock.id)}
          onReset={() => actions.resetBlock(currentBlock.id)}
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
      ) : currentExercise && !listBlock ? (
        <ExerciseDetails exercise={currentExercise} />
      ) : null}
    </section>
  )
}
