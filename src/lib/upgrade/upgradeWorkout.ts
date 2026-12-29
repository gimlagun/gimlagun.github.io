import { exerciseCatalogId, exerciseName } from '../exerciseRef'
import type { WorkoutSession as UpgradedSession } from '../routines'
import {
  blockEntryKeys,
  blockExercises,
  entryOccurrence,
  entrySide,
  exerciseSides,
  isOldActiveWorkout,
  type ActiveWorkout,
  type Exercise,
  type PerformedItem,
  type RoutineBlock,
  type SetEntry,
  type WorkoutSession,
} from './oldModel'
import { upgradeSession } from './upgradeRecords'

/**
 * A workout in progress when the app updates is saved to history with the sets done, not converted
 * (`docs/workout-model-v2.md`, Existing data). It is what `buildSession` would have saved at the
 * moment of the last set, reduced to the old model.
 */

/** The block as the session runs it: the loads picked applied over the prescribed weights. */
function withLoads(block: RoutineBlock, loads: ActiveWorkout['loads']): RoutineBlock {
  const withLoad = (exercise: Exercise): Exercise =>
    exercise.id in loads
      ? { ...exercise, target: { ...exercise.target, weightKg: loads[exercise.id] ?? null } }
      : exercise

  if (block.kind === 'interval') {
    return block
  }
  if (block.kind === 'sets') {
    return { ...block, exercise: withLoad(block.exercise) }
  }

  return { ...block, exercises: block.exercises.map(withLoad) }
}

/** The blocks in session order, which Do later may have changed, with the loads applied. */
function sessionBlocks(workout: ActiveWorkout): RoutineBlock[] {
  const { blocks } = workout.routine
  return workout.blockOrder.flatMap((id) => {
    const block = blocks.find((item) => item.id === id)
    return block ? [withLoads(block, workout.loads)] : []
  })
}

/** Seconds a block's own clock had run at `at`, whether it was running or stopped. */
function blockSecondsAt(workout: ActiveWorkout, blockId: string, at: number): number {
  const activity = workout.activity
  if (activity?.kind === 'block' && activity.blockId === blockId) {
    const now = Math.min(workout.pausedAt ?? at, at)
    const elapsed = Math.max(0, (now - activity.startedAt) / 1000)
    return activity.seconds === null ? elapsed : Math.min(elapsed, activity.seconds)
  }

  return workout.blockElapsed[blockId] ?? 0
}

const confirmedOf = (entry: SetEntry): { confirmed?: boolean } =>
  entry.confirmed === undefined ? {} : { confirmed: entry.confirmed }

const iso = (time: number): string => new Date(time).toISOString()

function itemsOf(
  blocks: RoutineBlock[],
  entries: ActiveWorkout['entries'],
  finishedAt: number,
  language: string,
): PerformedItem[] {
  const items: PerformedItem[] = []

  for (const block of blocks) {
    if (block.kind === 'interval' || block.kind === 'amrap' || block.kind === 'emom') {
      ;(entries[block.id] ?? []).forEach((entry, index) => {
        if (!entry.done) {
          return
        }

        const completedAt = iso(entry.completedAt ?? finishedAt)
        if (block.kind === 'interval') {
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
            completedAt,
            ...confirmedOf(entry),
          })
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
              completedAt,
              ...confirmedOf(entry),
            })
          }
        }
      })

      continue
    }

    for (const exercise of blockExercises(block)) {
      ;(entries[exercise.id] ?? []).forEach((entry, index) => {
        if (!entry.done) {
          return
        }

        const occurrence = entryOccurrence(exercise, index)
        items.push({
          blockId: block.id,
          exerciseName: exerciseName(exercise.ref, language),
          catalogId: exerciseCatalogId(exercise.ref),
          roundIndex: block.kind === 'sets' ? 0 : occurrence,
          setIndex: index,
          side: entrySide(exercise, index),
          target: exercise.target,
          actual: {
            value: entry.value,
            weightKg: entry.weightKg,
            rpe: entry.rpe,
            durationSeconds: entry.durationSeconds,
          },
          completedAt: iso(entry.completedAt ?? finishedAt),
          ...confirmedOf(entry),
        })
      })
    }
  }

  return items
}

/** What `buildSession` set for a ladder: the rung's own count is the target. */
function ladderItems(blocks: RoutineBlock[], items: PerformedItem[]): PerformedItem[] {
  const ladders = new Map(
    blocks.flatMap((block) => (block.kind === 'ladder' ? [[block.id, block] as const] : [])),
  )

  return items.map((item) => {
    const ladder = ladders.get(item.blockId)
    const value = ladder?.scheme[item.roundIndex]
    return value === undefined ? item : { ...item, target: { ...item.target, value } }
  })
}

function lastCompletion(workout: ActiveWorkout): number | null {
  let last: number | null = null
  for (const entries of Object.values(workout.entries)) {
    for (const entry of entries) {
      if (entry.done && entry.completedAt !== null && entry.completedAt > (last ?? -Infinity)) {
        last = entry.completedAt
      }
    }
  }

  return last
}

/**
 * The session an old workout in progress becomes: null when it never started or has no set done.
 * It ends at the last set done, and its length leaves out the pauses. The id comes from the
 * routine and the start, so doing it twice, on this device or another, gives the same session.
 */
export function sessionFromOldWorkout(value: unknown, language = 'en'): UpgradedSession | null {
  if (!isOldActiveWorkout(value) || value.startedAt === null) {
    return null
  }

  const startedAt = value.startedAt
  const blocks = sessionBlocks(value)
  const finishedAt = Math.max(startedAt, lastCompletion(value) ?? startedAt)
  const items = ladderItems(blocks, itemsOf(blocks, value.entries, finishedAt, language))
  if (items.length === 0) {
    return null
  }

  const blockTimes: Record<string, number> = {}
  for (const block of blocks) {
    if (block.kind !== 'ladder' && block.kind !== 'forTime') {
      continue
    }

    const finished = blockEntryKeys(block).every((key) =>
      (value.entries[key] ?? []).every((entry) => entry.done),
    )
    const seconds = Math.round(blockSecondsAt(value, block.id, finishedAt))
    if (finished && seconds > 0) {
      blockTimes[block.id] = seconds
    }
  }

  const { routine } = value
  const session: WorkoutSession = {
    id: `${routine.id}-${startedAt}`,
    routineId: routine.id,
    routineName: routine.name,
    startedAt: iso(startedAt),
    finishedAt: iso(finishedAt),
    durationSeconds: Math.max(0, Math.floor((finishedAt - startedAt - value.pausedMs) / 1000)),
    prescription: blocks,
    items,
    plan: value.plan,
    notes: '',
    ...(Object.keys(blockTimes).length > 0 ? { blockTimes } : {}),
  }

  return upgradeSession(session)
}
