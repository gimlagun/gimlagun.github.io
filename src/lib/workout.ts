import { blockEntryKeys, blockExercises, blockOccurrences } from './blocks'
import {
  createId,
  type Metric,
  type PerformedItem,
  type Routine,
  type SessionPlanContext,
  type SetEntry,
  type WorkoutSession,
} from './routines'

export function initialEntries(routine: Routine): Record<string, SetEntry[]> {
  const result: Record<string, SetEntry[]> = {}

  for (const block of routine.blocks) {
    if (block.kind === 'interval') {
      result[block.id] = Array.from({ length: block.rounds }, () => ({
        value: block.work.value,
        weightKg: null,
        done: false,
        completedAt: null,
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
      }))
      continue
    }

    if (block.kind === 'ladder') {
      for (const exercise of block.exercises) {
        result[exercise.id] = block.scheme.map((value) => ({
          value,
          weightKg: exercise.target.weightKg,
          done: false,
          completedAt: null,
        }))
      }
      continue
    }

    for (const exercise of blockExercises(block)) {
      result[exercise.id] = Array.from({ length: blockOccurrences(block) }, () => ({
        value: exercise.target.value,
        weightKg: exercise.target.weightKg,
        done: false,
        completedAt: null,
      }))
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
  /** The block's own clock completes this step; no manual check. */
  autoComplete?: boolean
}

/** Flat queue of steps for the "now / next" guidance, in routine order. */
export function buildSteps(routine: Routine, t: (key: string) => string): WorkoutStep[] {
  const steps: WorkoutStep[] = []

  for (const block of routine.blocks) {
    switch (block.kind) {
      case 'sets':
        for (let setIndex = 0; setIndex < block.sets; setIndex += 1) {
          steps.push({
            key: block.exercise.id,
            index: setIndex,
            label: `${block.exercise.name} · ${t('workout.set')} ${setIndex + 1}`,
            metric: block.exercise.target.metric,
            targetValue: block.exercise.target.value,
            weightKg: block.exercise.target.weightKg,
            restAfterSeconds: block.setDurationSeconds !== null ? 0 : block.restSeconds,
            timerCapable: block.exercise.target.metric === 'time',
          })
        }
        break
      case 'circuit':
        for (let roundIndex = 0; roundIndex < block.rounds; roundIndex += 1) {
          block.exercises.forEach((exercise, exerciseIndex) => {
            steps.push({
              key: exercise.id,
              index: roundIndex,
              label: `${exercise.name} · ${t('workout.round')} ${roundIndex + 1}`,
              metric: exercise.target.metric,
              targetValue: exercise.target.value,
              weightKg: exercise.target.weightKg,
              restAfterSeconds:
                block.roundDurationSeconds !== null
                  ? 0
                  : exerciseIndex === block.exercises.length - 1
                    ? block.restBetweenRoundsSeconds
                    : block.restBetweenExercisesSeconds,
              timerCapable: exercise.target.metric === 'time',
            })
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
            autoComplete: true,
          })
        }
        break
      case 'ladder':
        block.scheme.forEach((reps, roundIndex) => {
          block.exercises.forEach((exercise) => {
            steps.push({
              key: exercise.id,
              index: roundIndex,
              label: `${exercise.name} · ${t('workout.round')} ${roundIndex + 1}`,
              metric: exercise.target.metric,
              targetValue: reps,
              weightKg: exercise.target.weightKg,
              restAfterSeconds: 0,
              timerCapable: exercise.target.metric === 'time',
            })
          })
        })
        break
      case 'forTime':
        for (let roundIndex = 0; roundIndex < block.rounds; roundIndex += 1) {
          block.exercises.forEach((exercise) => {
            steps.push({
              key: exercise.id,
              index: roundIndex,
              label: `${exercise.name} · ${t('workout.round')} ${roundIndex + 1}`,
              metric: exercise.target.metric,
              targetValue: exercise.target.value,
              weightKg: exercise.target.weightKg,
              restAfterSeconds: 0,
              timerCapable: exercise.target.metric === 'time',
            })
          })
        }
        break
      case 'amrap':
        break
    }
  }

  return steps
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

    return sum + (block.kind === 'emom' ? done * block.exercises.length : done)
  }, 0)
}

/** Freezes a finished workout into a session, deriving items from the live entries. */
export function buildSession({
  routine,
  entries,
  startedAt,
  plan,
  finishedAt = Date.now(),
}: {
  routine: Routine
  entries: Record<string, SetEntry[]>
  startedAt: number
  plan: SessionPlanContext | null
  finishedAt?: number
}): WorkoutSession {
  const items: PerformedItem[] = []

  for (const block of routine.blocks) {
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
          target: { metric: block.work.metric, value: block.work.value, weightKg: null },
          actual: { value: entry.value, weightKg: null },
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
          items.push({
            blockId: block.id,
            exerciseName: exercise.name,
            catalogId: exercise.catalogId,
            roundIndex: index,
            setIndex: 0,
            target: exercise.target,
            actual: { value: exercise.target.value, weightKg: exercise.target.weightKg },
            completedAt: new Date(entry.completedAt ?? finishedAt).toISOString(),
          })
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

          items.push({
            blockId: block.id,
            exerciseName: exercise.name,
            catalogId: exercise.catalogId,
            roundIndex: index,
            setIndex: index,
            target: {
              ...exercise.target,
              value: block.scheme[index] ?? exercise.target.value,
            },
            actual: { value: entry.value, weightKg: entry.weightKg },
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
          exerciseName: exercise.name,
          catalogId: exercise.catalogId,
          roundIndex: block.kind === 'circuit' || block.kind === 'forTime' ? index : 0,
          setIndex: index,
          target: exercise.target,
          actual: { value: entry.value, weightKg: entry.weightKg },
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
    durationSeconds: Math.round((finishedAt - startedAt) / 1000),
    prescription: routine.blocks,
    items,
    plan,
  }
}
