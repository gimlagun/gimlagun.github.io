import { exerciseCatalogId, exerciseName } from '../exerciseRef'
import { createId, type SessionPlanContext } from '../routines'
import {
  blockEntryKeys,
  blockExercises,
  blockOccurrences,
  entryOccurrence,
  entrySide,
  exerciseSides,
  type ActiveWorkout,
  type Exercise,
  type PerformedItem,
  type Routine,
  type SessionLoads,
  type SetEntry,
  type WorkoutSession,
} from './oldModel'

/**
 * A frozen copy of what the old engine did to start and finish a workout, so the tests of the
 * upgrade can make old workouts and old sessions as the app made them. Nothing here changes.
 */

type BlockClock = (blockId: string) => number

/** The routine with the loads picked for this session applied over the prescribed weights. */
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
        confirmed: false,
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
        confirmed: false,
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
          confirmed: false,
        }),
      )
    }
  }

  return result
}

export function createActiveWorkout(
  routine: Routine,
  { plan = null, loads = {} }: { plan?: SessionPlanContext | null; loads?: SessionLoads } = {},
): ActiveWorkout {
  return {
    routine,
    blockOrder: routine.blocks.map((block) => block.id),
    startedAt: null,
    pausedAt: null,
    pausedMs: 0,
    activity: null,
    autoContinue: false,
    blockElapsed: {},
    loggedAway: null,
    entries: initialEntries(applySessionLoads(routine, loads)),
    loads,
    plan,
  }
}

function confirmedOf(entry: SetEntry): { confirmed?: boolean } {
  return entry.confirmed === undefined ? {} : { confirmed: entry.confirmed }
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
          ...confirmedOf(entry),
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
              ...confirmedOf(entry),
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
            ...confirmedOf(entry),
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
          ...confirmedOf(entry),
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
