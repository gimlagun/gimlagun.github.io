import {
  blockEntryKeys,
  blockExercises,
  blockOccurrences,
  blockSideUnits,
  entryOccurrence,
  entryRestSeconds,
  entrySide,
  exerciseSides,
} from './blocks'
import { exerciseCatalogId, exerciseName } from './exerciseRef'
import {
  createId,
  type Exercise,
  type Metric,
  type PerformedItem,
  type Routine,
  type SessionLoads,
  type SessionPlanContext,
  type SetEntry,
  type Side,
  type WorkoutSession,
} from './routines'

/**
 * The routine with the loads picked for this session applied over the
 * prescribed weights, so entries, steps, summaries and the saved session all
 * read one adjusted prescription. Exercises without a picked load keep theirs.
 */
export function applySessionLoads(routine: Routine, loads: SessionLoads): Routine {
  if (Object.keys(loads).length === 0) {
    return routine
  }

  const withLoad = (exercise: Exercise): Exercise =>
    exercise.id in loads
      ? { ...exercise, target: { ...exercise.target, weightKg: loads[exercise.id] ?? null } }
      : exercise

  return {
    ...routine,
    blocks: routine.blocks.map((block) => {
      if (block.kind === 'interval') {
        return block
      }

      if (block.kind === 'sets') {
        return { ...block, exercise: withLoad(block.exercise) }
      }

      return { ...block, exercises: block.exercises.map(withLoad) }
    }),
  }
}

export function initialEntries(routine: Routine): Record<string, SetEntry[]> {
  const result: Record<string, SetEntry[]> = {}

  for (const block of routine.blocks) {
    if (block.kind === 'interval') {
      result[block.id] = Array.from({ length: block.rounds }, () => ({
        value: block.work.value,
        weightKg: null,
        done: false,
        completedAt: null,
        side: null,
        rpe: null,
        durationSeconds: null,
      }))
      continue
    }

    if (block.kind === 'amrap') {
      result[block.id] = []
      continue
    }

    if (block.kind === 'emom') {
      result[block.id] = Array.from({ length: block.rounds }, () => ({
        value: null,
        weightKg: null,
        done: false,
        completedAt: null,
        side: null,
        rpe: null,
        durationSeconds: null,
      }))
      continue
    }

    for (const exercise of blockExercises(block)) {
      result[exercise.id] = Array.from(
        { length: blockOccurrences(block) * exerciseSides(exercise) },
        (_, index) => ({
          value:
            block.kind === 'ladder'
              ? (block.scheme[entryOccurrence(exercise, index)] ?? exercise.target.value)
              : exercise.target.value,
          weightKg: exercise.target.weightKg,
          done: false,
          completedAt: null,
          side: entrySide(exercise, index),
          rpe: null,
          durationSeconds: null,
        }),
      )
    }
  }

  return result
}

export type WorkoutStep = {
  key: string
  index: number
  label: string
  metric: Metric
  targetValue: number
  weightKg: number | null
  restAfterSeconds: number
  timerCapable: boolean
  /** Side this step covers, when the exercise is per side. */
  side: Side | null
  /** The block's own clock completes this step; no manual check. */
  autoComplete?: boolean
  /** A whole AMRAP block: it logs rounds and is over when its clock is. */
  amrap?: boolean
}

function stepLabel(name: string, side: Side | null, context: string, t: (key: string) => string) {
  return side ? `${name} · ${t(`workout.sides.${side}`)} · ${context}` : `${name} · ${context}`
}

/** Flat queue of steps for the "now / next" guidance, in routine order. */
export function buildSteps(
  routine: Routine,
  t: (key: string) => string,
  language: string,
): WorkoutStep[] {
  const steps: WorkoutStep[] = []

  for (const block of routine.blocks) {
    switch (block.kind) {
      case 'sets':
        for (let index = 0; index < block.sets * exerciseSides(block.exercise); index += 1) {
          const side = entrySide(block.exercise, index)
          const setIndex = entryOccurrence(block.exercise, index)

          steps.push({
            key: block.exercise.id,
            index,
            label: stepLabel(
              exerciseName(block.exercise.ref, language),
              side,
              `${t('workout.set')} ${setIndex + 1}`,
              t,
            ),
            metric: block.exercise.target.metric,
            targetValue: block.exercise.target.value,
            weightKg: block.exercise.target.weightKg,
            restAfterSeconds: entryRestSeconds(block, block.exercise.id, index),
            timerCapable: block.exercise.target.metric === 'time',
            side,
          })
        }
        break
      case 'circuit':
        for (let roundIndex = 0; roundIndex < block.rounds; roundIndex += 1) {
          block.exercises.forEach((exercise) => {
            const sides = exerciseSides(exercise)

            for (let sideIndex = 0; sideIndex < sides; sideIndex += 1) {
              steps.push({
                key: exercise.id,
                index: roundIndex * sides + sideIndex,
                label: stepLabel(
                  exerciseName(exercise.ref, language),
                  entrySide(exercise, sideIndex),
                  `${t('workout.round')} ${roundIndex + 1}`,
                  t,
                ),
                metric: exercise.target.metric,
                targetValue: exercise.target.value,
                weightKg: exercise.target.weightKg,
                restAfterSeconds: entryRestSeconds(
                  block,
                  exercise.id,
                  roundIndex * sides + sideIndex,
                ),
                timerCapable: exercise.target.metric === 'time',
                side: entrySide(exercise, sideIndex),
              })
            }
          })
        }
        break
      case 'interval':
        for (let roundIndex = 0; roundIndex < block.rounds; roundIndex += 1) {
          steps.push({
            key: block.id,
            index: roundIndex,
            label: `${block.name} · ${t('workout.round')} ${roundIndex + 1}`,
            metric: block.work.metric,
            targetValue: block.work.value,
            weightKg: null,
            restAfterSeconds: block.restSeconds,
            timerCapable: false,
            side: null,
          })
        }
        break
      case 'emom':
        for (let roundIndex = 0; roundIndex < block.rounds; roundIndex += 1) {
          steps.push({
            key: block.id,
            index: roundIndex,
            label: `${t('workout.emom')} · ${t('workout.round')} ${roundIndex + 1}`,
            metric: 'time',
            targetValue: block.everySeconds,
            weightKg: null,
            restAfterSeconds: 0,
            timerCapable: false,
            side: null,
            autoComplete: true,
          })
        }
        break
      case 'ladder':
        block.scheme.forEach((reps, roundIndex) => {
          block.exercises.forEach((exercise) => {
            const sides = exerciseSides(exercise)

            for (let sideIndex = 0; sideIndex < sides; sideIndex += 1) {
              steps.push({
                key: exercise.id,
                index: roundIndex * sides + sideIndex,
                label: stepLabel(
                  exerciseName(exercise.ref, language),
                  entrySide(exercise, sideIndex),
                  `${t('workout.round')} ${roundIndex + 1}`,
                  t,
                ),
                metric: exercise.target.metric,
                targetValue: reps,
                weightKg: exercise.target.weightKg,
                restAfterSeconds: 0,
                timerCapable: exercise.target.metric === 'time',
                side: entrySide(exercise, sideIndex),
              })
            }
          })
        })
        break
      case 'forTime':
        for (let roundIndex = 0; roundIndex < block.rounds; roundIndex += 1) {
          block.exercises.forEach((exercise) => {
            const sides = exerciseSides(exercise)

            for (let sideIndex = 0; sideIndex < sides; sideIndex += 1) {
              steps.push({
                key: exercise.id,
                index: roundIndex * sides + sideIndex,
                label: stepLabel(
                  exerciseName(exercise.ref, language),
                  entrySide(exercise, sideIndex),
                  `${t('workout.round')} ${roundIndex + 1}`,
                  t,
                ),
                metric: exercise.target.metric,
                targetValue: exercise.target.value,
                weightKg: exercise.target.weightKg,
                restAfterSeconds: 0,
                timerCapable: exercise.target.metric === 'time',
                side: entrySide(exercise, sideIndex),
              })
            }
          })
        }
        break
      case 'amrap':
        steps.push({
          key: block.id,
          index: 0,
          label: t('workout.amrap'),
          metric: 'time',
          targetValue: block.durationSeconds,
          weightKg: null,
          restAfterSeconds: 0,
          timerCapable: false,
          side: null,
          amrap: true,
        })
        break
    }
  }

  return steps
}

/** Seconds a block's own clock has run, whether it is running or stopped. */
export type BlockClock = (blockId: string) => number

/** An AMRAP is over once its clock has run its whole duration, or the user ended it. */
export function isStepDone(
  step: WorkoutStep,
  entries: Record<string, SetEntry[]>,
  blockSeconds: BlockClock,
): boolean {
  if (step.amrap) {
    return blockSeconds(step.key) >= step.targetValue
  }

  return entries[step.key]?.[step.index]?.done === true
}

/** AMRAP blocks nobody has run: no round logged and time still on the clock. */
export function unrunAmraps(
  routine: Routine,
  entries: Record<string, SetEntry[]>,
  blockSeconds: BlockClock,
): number {
  return routine.blocks.filter(
    (block) =>
      block.kind === 'amrap' &&
      (entries[block.id]?.length ?? 0) === 0 &&
      blockSeconds(block.id) < block.durationSeconds,
  ).length
}

/** Share of the workout done, in percent. Each AMRAP counts as one unit, over when its clock is. */
export function workoutProgress(
  routine: Routine,
  blockSeconds: BlockClock,
  doneSets: number,
  totalSets: number,
): number {
  const amraps = routine.blocks.filter((block) => block.kind === 'amrap')
  const amrapsDone = amraps.filter(
    (block) => blockSeconds(block.id) >= block.durationSeconds,
  ).length
  const total = totalSets + amraps.length
  const done = doneSets + amrapsDone

  // Never round up to 100 while something is still left.
  return total === 0 ? 0 : done >= total ? 100 : Math.min(99, Math.round((done / total) * 100))
}

/**
 * Weights used this session that differ from what the routine prescribes, per
 * exercise id: the last completed set of each exercise counts.
 */
export function changedLoads(routine: Routine, entries: Record<string, SetEntry[]>): SessionLoads {
  const changed: SessionLoads = {}

  for (const block of routine.blocks) {
    if (block.kind === 'interval') {
      continue
    }

    for (const exercise of blockExercises(block)) {
      const done = (entries[exercise.id] ?? []).filter((entry) => entry.done)
      const last = done.sort((a, b) => (a.completedAt ?? 0) - (b.completedAt ?? 0)).at(-1)
      if (last && last.weightKg !== null && last.weightKg !== exercise.target.weightKg) {
        changed[exercise.id] = last.weightKg
      }
    }
  }

  return changed
}

/** Where the workout is, used to decide when a beginning deserves a cue. */
export type StepProgress = {
  /** `${key}:${index}` of the first unfinished step, or null when none is left. */
  stepId: string | null
  doneSets: number
  resting: boolean
}

/**
 * The cue to play when progress changes: 'start' when the next step begins, either
 * straight after the previous one or when rest ends, and 'finish' when the last step is
 * done. Null for the first snapshot, while resting (the beginning waits for rest to end)
 * and when the user undoes a set.
 */
export function stepCue(
  previous: StepProgress | null,
  next: StepProgress,
): 'start' | 'finish' | null {
  if (!previous) {
    return null
  }

  if (previous.resting && !next.resting) {
    return 'start'
  }

  if (next.resting || next.stepId === previous.stepId || next.doneSets <= previous.doneSets) {
    return null
  }

  return next.stepId === null ? 'finish' : 'start'
}

/** Sets ticked off so far, counting each EMOM round once per exercise in it. */
export function countDoneSets(routine: Routine, entries: Record<string, SetEntry[]>): number {
  return routine.blocks.reduce((sum, block) => {
    if (block.kind === 'amrap') {
      return sum
    }

    const done = blockEntryKeys(block).reduce(
      (count, key) => count + (entries[key]?.filter((entry) => entry.done).length ?? 0),
      0,
    )

    return sum + (block.kind === 'emom' ? done * blockSideUnits(block) : done)
  }, 0)
}

/** Freezes a finished workout into a session, deriving items from the live entries. */
export function buildSession({
  routine,
  entries,
  startedAt,
  finishedAt,
  durationSeconds,
  plan,
  language,
  blockSeconds,
}: {
  routine: Routine
  entries: Record<string, SetEntry[]>
  /** Seconds each block's own clock has run, read at the moment the workout finishes. */
  blockSeconds: BlockClock
  startedAt: number
  finishedAt: number
  /** Training time: the session clock, without pauses. */
  durationSeconds: number
  plan: SessionPlanContext | null
  /** Language the exercise names are resolved in for the frozen snapshot. */
  language: string
}): WorkoutSession {
  const items: PerformedItem[] = []
  const blockTimes: Record<string, number> = {}

  for (const block of routine.blocks) {
    if (block.kind === 'ladder' || block.kind === 'forTime') {
      const keys = blockEntryKeys(block)
      const finished = keys.every((key) => (entries[key] ?? []).every((entry) => entry.done))
      const seconds = Math.round(blockSeconds(block.id))
      if (finished && seconds > 0) {
        blockTimes[block.id] = seconds
      }
    }

    if (block.kind === 'interval') {
      ;(entries[block.id] ?? []).forEach((entry, index) => {
        if (!entry.done) {
          return
        }

        items.push({
          blockId: block.id,
          exerciseName: block.name,
          catalogId: null,
          roundIndex: index,
          setIndex: 0,
          side: null,
          target: { metric: block.work.metric, value: block.work.value, weightKg: null },
          actual: {
            value: entry.value,
            weightKg: null,
            rpe: entry.rpe,
            durationSeconds: entry.durationSeconds,
          },
          completedAt: new Date(entry.completedAt ?? finishedAt).toISOString(),
        })
      })

      continue
    }

    if (block.kind === 'amrap' || block.kind === 'emom') {
      ;(entries[block.id] ?? []).forEach((entry, index) => {
        if (!entry.done) {
          return
        }

        for (const exercise of block.exercises) {
          for (let sideIndex = 0; sideIndex < exerciseSides(exercise); sideIndex += 1) {
            items.push({
              blockId: block.id,
              exerciseName: exerciseName(exercise.ref, language),
              catalogId: exerciseCatalogId(exercise.ref),
              roundIndex: index,
              setIndex: sideIndex,
              side: entrySide(exercise, sideIndex),
              target: exercise.target,
              actual: {
                value: exercise.target.value,
                weightKg: exercise.target.weightKg,
                rpe: null,
                durationSeconds: null,
              },
              completedAt: new Date(entry.completedAt ?? finishedAt).toISOString(),
            })
          }
        }
      })

      continue
    }

    if (block.kind === 'ladder') {
      for (const exercise of block.exercises) {
        ;(entries[exercise.id] ?? []).forEach((entry, index) => {
          if (!entry.done) {
            return
          }

          const roundIndex = entryOccurrence(exercise, index)

          items.push({
            blockId: block.id,
            exerciseName: exerciseName(exercise.ref, language),
            catalogId: exerciseCatalogId(exercise.ref),
            roundIndex,
            setIndex: index,
            side: entrySide(exercise, index),
            target: {
              ...exercise.target,
              value: block.scheme[roundIndex] ?? exercise.target.value,
            },
            actual: {
              value: entry.value,
              weightKg: entry.weightKg,
              rpe: entry.rpe,
              durationSeconds: entry.durationSeconds,
            },
            completedAt: new Date(entry.completedAt ?? finishedAt).toISOString(),
          })
        })
      }

      continue
    }

    for (const exercise of blockExercises(block)) {
      const blockEntries = entries[exercise.id] ?? []

      blockEntries.forEach((entry, index) => {
        if (!entry.done) {
          return
        }

        items.push({
          blockId: block.id,
          exerciseName: exerciseName(exercise.ref, language),
          catalogId: exerciseCatalogId(exercise.ref),
          roundIndex:
            block.kind === 'circuit' || block.kind === 'forTime'
              ? entryOccurrence(exercise, index)
              : 0,
          setIndex: index,
          side: entrySide(exercise, index),
          target: exercise.target,
          actual: {
            value: entry.value,
            weightKg: entry.weightKg,
            rpe: entry.rpe,
            durationSeconds: entry.durationSeconds,
          },
          completedAt: new Date(entry.completedAt ?? finishedAt).toISOString(),
        })
      })
    }
  }

  return {
    id: createId(),
    routineId: routine.id,
    routineName: routine.name,
    startedAt: new Date(startedAt).toISOString(),
    finishedAt: new Date(finishedAt).toISOString(),
    durationSeconds,
    prescription: routine.blocks,
    items,
    plan,
    notes: '',
    ...(Object.keys(blockTimes).length > 0 ? { blockTimes } : {}),
  }
}
