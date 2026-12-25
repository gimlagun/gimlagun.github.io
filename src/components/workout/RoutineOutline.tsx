import type { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { BlockTimer, EmomTimer } from '@/components/workout/BlockTimers'
import {
  ExerciseDetails,
  ExerciseSummaryList,
  LastPerformanceHint,
} from '@/components/workout/ExerciseInfo'
import { RoundsList } from '@/components/workout/RoundsList'
import { SetCard } from '@/components/workout/SetCard'
import { useNow } from '@/hooks/useNow'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { blockEntryKeys, blockTotalEntries, entryOccurrence } from '@/lib/blocks'
import { exerciseLoadKind, exerciseName, exerciseTakesWeight } from '@/lib/exerciseRef'
import { formatDuration } from '@/lib/format'
import { lastPerformedSets, type PerformanceSource } from '@/lib/history'
import { formatMetricValue } from '@/lib/metrics'
import type { ActiveWorkout, Routine, RoutineBlock, SetEntry } from '@/lib/routines'
import { primaryButton, secondaryButton } from '@/lib/styles'
import { formatWeight } from '@/lib/units'
import { activityRemaining, blockSeconds } from '@/lib/workoutClock'

/** What the full routine can ask of the workout; each one is an action of the user. */
export type OutlineActions = {
  startHold: (key: string, index: number) => void
  cancelHold: () => void
  toggle: (key: string, index: number) => void
  update: (key: string, index: number, patch: Partial<Pick<SetEntry, 'value' | 'weightKg'>>) => void
  startBlock: (blockId: string) => void
  resetBlock: (blockId: string) => void
  addRound: (blockId: string) => void
  undoRound: (blockId: string) => void
}

/** Every block of the session with its sets, to look ahead, correct a set or do one out of turn. */
export function RoutineOutline({
  listRef,
  workout,
  routine,
  currentBlock,
  pastPerformance,
  actions,
}: {
  listRef: Ref<HTMLOListElement>
  workout: ActiveWorkout
  /** The routine as the session runs it. */
  routine: Routine
  currentBlock: RoutineBlock | null
  pastPerformance: PerformanceSource[]
  actions: OutlineActions
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const unit = useWeightUnit()
  const now = useNow()
  const { entries, activity } = workout
  const showBlockCount = routine.blocks.length > 1

  /** The running hold of a set, when it is the one on the clock. */
  function holdOf(key: string, index: number): { remaining: number } | null {
    return activity?.kind === 'hold' && activity.key === key && activity.index === index
      ? { remaining: Math.ceil(activityRemaining(workout, now) ?? 0) }
      : null
  }

  return (
    <ol
      ref={listRef}
      className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 py-3 display:px-8"
    >
      {routine.blocks.map((block) => {
        const blockTotal = blockTotalEntries(block)
        const blockDone = blockEntryKeys(block).reduce(
          (sum, key) => sum + (entries[key]?.filter((entry) => entry.done).length ?? 0),
          0,
        )

        if (block.kind === 'sets') {
          return (
            <li key={block.id}>
              <section
                aria-labelledby={`block-${block.id}`}
                className="rounded-2xl border border-line bg-surface-raised p-4 sm:p-5"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h2 id={`block-${block.id}`} className="text-lg font-semibold">
                    {exerciseName(block.exercise.ref, language)}
                  </h2>
                  <span className="text-sm text-ink-muted tabular-nums">
                    {blockDone} / {blockTotal}
                  </span>
                </div>

                <ExerciseDetails exercise={block.exercise} />
                <LastPerformanceHint
                  performance={lastPerformedSets(pastPerformance, block.exercise, language)}
                />

                {block.warmup.length > 0 ? (
                  <p className="mt-2 text-sm text-ink-muted">
                    <span className="font-medium">{t('workout.warmup')}:</span>{' '}
                    {block.warmup.map((set, index) => (
                      <span key={index}>
                        {index > 0 ? ' · ' : ''}
                        {formatMetricValue(block.exercise.target.metric, set.value)}
                        {set.weightKg !== null
                          ? ` × ${formatWeight(set.weightKg, unit)} ${unit}`
                          : ''}
                      </span>
                    ))}
                  </p>
                ) : null}

                <ul className="mt-3 flex flex-col gap-2">
                  {(entries[block.exercise.id] ?? []).map((entry, index) => {
                    const setNumber = entryOccurrence(block.exercise, index) + 1
                    const title = `${t('workout.set')} ${setNumber}${
                      entry.side ? ` · ${t(`workout.sides.${entry.side}`)}` : ''
                    }`

                    return (
                      <li key={index} data-step={`${block.exercise.id}:${index}`}>
                        <SetCard
                          title={title}
                          name={exerciseName(block.exercise.ref, language)}
                          metric={block.exercise.target.metric}
                          entry={entry}
                          contextLabel={title}
                          loadKind={exerciseLoadKind(block.exercise.ref)}
                          showWeight={exerciseTakesWeight(block.exercise.ref, entry.weightKg)}
                          hold={holdOf(block.exercise.id, index)}
                          onStartHold={() => actions.startHold(block.exercise.id, index)}
                          onResetHold={actions.cancelHold}
                          onToggle={() => actions.toggle(block.exercise.id, index)}
                          onChange={(patch) => actions.update(block.exercise.id, index, patch)}
                        />
                      </li>
                    )
                  })}
                </ul>
              </section>
            </li>
          )
        }

        if (block.kind === 'interval') {
          return (
            <li key={block.id}>
              <section
                aria-labelledby={`block-${block.id}`}
                className="rounded-2xl border border-line bg-surface-raised p-4 sm:p-5"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h2 id={`block-${block.id}`} className="text-lg font-semibold">
                    {block.name}
                  </h2>
                  <span className="text-sm text-ink-muted tabular-nums">
                    {blockDone} / {blockTotal}
                  </span>
                </div>

                {currentBlock?.id === block.id || block.work.metric === 'time' ? null : (
                  <BlockTimer
                    workout={workout}
                    blockId={block.id}
                    countUp
                    onStart={() => actions.startBlock(block.id)}
                    onReset={() => actions.resetBlock(block.id)}
                  />
                )}

                <ul className="mt-3 flex flex-col gap-2">
                  {(entries[block.id] ?? []).map((entry, roundIndex) => (
                    <li key={roundIndex} data-step={`${block.id}:${roundIndex}`}>
                      <SetCard
                        title={`${t('workout.round')} ${roundIndex + 1}`}
                        name={block.name}
                        metric={block.work.metric}
                        entry={entry}
                        contextLabel={`${t('workout.round')} ${roundIndex + 1}`}
                        showWeight={false}
                        hold={holdOf(block.id, roundIndex)}
                        onStartHold={() => actions.startHold(block.id, roundIndex)}
                        onResetHold={actions.cancelHold}
                        onToggle={() => actions.toggle(block.id, roundIndex)}
                        onChange={(patch) => actions.update(block.id, roundIndex, patch)}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            </li>
          )
        }

        if (block.kind === 'amrap') {
          const rounds = entries[block.id] ?? []
          const timeUp = blockSeconds(workout, block.id, now) >= block.durationSeconds

          const current = currentBlock?.id === block.id

          return (
            <li key={block.id} data-step={`${block.id}:0`}>
              <section
                aria-labelledby={`block-${block.id}`}
                className="rounded-2xl border border-line bg-surface-raised p-4 sm:p-5"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h2 id={`block-${block.id}`} className="text-lg font-semibold">
                    {t('workout.amrap')}
                  </h2>
                  <span
                    className={`text-sm tabular-nums ${timeUp ? 'font-semibold text-accent' : 'text-ink-muted'}`}
                  >
                    {timeUp ? t('workout.timeUp') : null}{' '}
                    {current ? null : `${t('workout.roundsDone')}: ${rounds.length}`}
                  </span>
                </div>

                {current ? null : (
                  <BlockTimer
                    workout={workout}
                    blockId={block.id}
                    seconds={block.durationSeconds}
                    onStart={() => actions.startBlock(block.id)}
                    onReset={() => actions.resetBlock(block.id)}
                  />
                )}

                <ExerciseSummaryList
                  exercises={block.exercises}
                  pastPerformance={pastPerformance}
                />

                {current ? null : (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => actions.addRound(block.id)}
                      className={primaryButton}
                    >
                      {t('workout.completeRound')}
                    </button>
                    {rounds.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => actions.undoRound(block.id)}
                        className={secondaryButton}
                      >
                        {t('workout.undoRound')}
                      </button>
                    ) : null}
                  </div>
                )}
              </section>
            </li>
          )
        }

        if (block.kind === 'emom') {
          const rounds = entries[block.id] ?? []
          const roundsDone = rounds.filter((entry) => entry.done).length

          return (
            <li key={block.id}>
              <section
                aria-labelledby={`block-${block.id}`}
                className="rounded-2xl border border-line bg-surface-raised p-4 sm:p-5"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h2 id={`block-${block.id}`} className="text-lg font-semibold">
                    {t('workout.emom')}
                  </h2>
                  <span className="text-sm text-ink-muted tabular-nums">
                    {roundsDone} / {block.rounds}
                  </span>
                </div>

                <p className="mt-1 text-sm text-ink-muted">
                  {formatDuration(block.everySeconds)} × {block.rounds}
                </p>

                {currentBlock?.id === block.id ? null : (
                  <EmomTimer
                    workout={workout}
                    blockId={block.id}
                    everySeconds={block.everySeconds}
                    rounds={block.rounds}
                    onStart={() => actions.startBlock(block.id)}
                    onReset={() => actions.resetBlock(block.id)}
                  />
                )}

                <ExerciseSummaryList
                  exercises={block.exercises}
                  pastPerformance={pastPerformance}
                />

                <ul className="mt-3 flex flex-col gap-1">
                  {rounds.map((entry, roundIndex) => (
                    <li
                      key={roundIndex}
                      data-step={`${block.id}:${roundIndex}`}
                      className={`flex min-h-10 items-center justify-between gap-3 rounded-lg border px-3 py-1.5 text-sm ${
                        entry.done ? 'border-accent bg-accent-soft' : 'border-line bg-surface'
                      }`}
                    >
                      <span className="font-medium">
                        {t('workout.round')} {roundIndex + 1}
                      </span>
                      {entry.done ? (
                        <span aria-hidden="true" className="text-accent">
                          ✓
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            </li>
          )
        }

        if (block.kind === 'ladder') {
          return (
            <li key={block.id}>
              <section
                aria-labelledby={`block-${block.id}`}
                className="rounded-2xl border border-line bg-surface-raised p-4 sm:p-5"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h2 id={`block-${block.id}`} className="text-lg font-semibold">
                    {t('workout.ladder')}
                  </h2>
                  <span className="text-sm text-ink-muted tabular-nums">
                    {blockDone} / {blockTotal}
                  </span>
                </div>

                {currentBlock?.id === block.id ? null : (
                  <>
                    <p className="mt-1 text-sm text-ink-muted">{block.scheme.join(' · ')}</p>
                    <ExerciseSummaryList
                      exercises={block.exercises}
                      pastPerformance={pastPerformance}
                      hideValue
                    />
                  </>
                )}

                <RoundsList
                  rounds={block.scheme.length}
                  exercises={block.exercises}
                  entries={entries}
                  holdOf={holdOf}
                  onStartHold={actions.startHold}
                  onResetHold={actions.cancelHold}
                  onToggle={(exercise, roundIndex) => actions.toggle(exercise.id, roundIndex)}
                  onUpdate={actions.update}
                />
              </section>
            </li>
          )
        }

        if (block.kind === 'forTime') {
          return (
            <li key={block.id}>
              <section
                aria-labelledby={`block-${block.id}`}
                className="rounded-2xl border border-line bg-surface-raised p-4 sm:p-5"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h2 id={`block-${block.id}`} className="text-lg font-semibold">
                    {t('workout.forTime')}
                  </h2>
                  <span className="text-sm text-ink-muted tabular-nums">
                    {blockDone} / {blockTotal}
                  </span>
                </div>

                {currentBlock?.id === block.id ? null : (
                  <>
                    {block.timeCapSeconds ? (
                      <p className="mt-1 text-sm text-ink-muted">
                        {t('workout.timeCap')}: {formatDuration(block.timeCapSeconds)}
                      </p>
                    ) : null}
                    <BlockTimer
                      workout={workout}
                      blockId={block.id}
                      countUp
                      onStart={() => actions.startBlock(block.id)}
                      onReset={() => actions.resetBlock(block.id)}
                    />
                    <ExerciseSummaryList
                      exercises={block.exercises}
                      pastPerformance={pastPerformance}
                    />
                  </>
                )}

                <RoundsList
                  rounds={block.rounds}
                  exercises={block.exercises}
                  entries={entries}
                  holdOf={holdOf}
                  onStartHold={actions.startHold}
                  onResetHold={actions.cancelHold}
                  onToggle={(exercise, roundIndex) => actions.toggle(exercise.id, roundIndex)}
                  onUpdate={actions.update}
                />
              </section>
            </li>
          )
        }

        return (
          <li key={block.id}>
            <section
              aria-labelledby={`block-${block.id}`}
              className="rounded-2xl border border-line bg-surface-raised p-4 sm:p-5"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h2 id={`block-${block.id}`} className="text-lg font-semibold">
                  {t('workout.circuit')}
                </h2>
                {showBlockCount ? (
                  <span className="text-sm text-ink-muted tabular-nums">
                    {blockDone} / {blockTotal}
                  </span>
                ) : null}
              </div>

              <ExerciseSummaryList exercises={block.exercises} pastPerformance={pastPerformance} />

              <RoundsList
                rounds={block.rounds}
                exercises={block.exercises}
                entries={entries}
                holdOf={holdOf}
                onStartHold={actions.startHold}
                onResetHold={actions.cancelHold}
                onToggle={(exercise, roundIndex) => actions.toggle(exercise.id, roundIndex)}
                onUpdate={actions.update}
              />
            </section>
          </li>
        )
      })}
    </ol>
  )
}
