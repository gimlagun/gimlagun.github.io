import type { EquipmentId } from '@/data/exercises'
import type { Block } from './blockModel'
import { targetForRound } from './blockHelpers'
import { catalogExercise } from './exerciseRef'
import { amountSeconds } from './timeAmounts'

/** Shortest countdown between two blocks that follow each other on their own. */
const MIN_BLOCK_LEAD_IN_SECONDS = 10

/** Time to change to the next block, which starts in what is left of this one's last window. */
const BLOCK_CHANGEOVER_SECONDS = 60

/** Equipment that has to be loaded, or that is a different station for every exercise. */
const SET_UP_EQUIPMENT: readonly EquipmentId[] = ['barbell', 'cable', 'machine']

/** Catalog equipment of a block, without bodyweight; optional gear counts when it has a weight. */
export function blockEquipment(block: Block): EquipmentId[] {
  const equipment = block.exercises.flatMap((exercise) => {
    const catalog = catalogExercise(exercise.ref)
    if (!catalog) {
      return []
    }

    const loaded = exercise.targets.some((target) => target.weightKg !== null)
    return [...catalog.equipment, ...(loaded ? (catalog.optionalEquipment ?? []) : [])]
  })
  return [...new Set(equipment)].filter((id) => id !== 'bodyweight')
}

/** Whether the block starts and ends by the clock, with nothing to tap. */
export function runsOnTheClock(block: Block): boolean {
  return block.format.kind === 'timed' || block.format.kind === 'every'
}

/** Time left in the last window of an `every` block once its estimated work is done. */
export function spareSeconds(block: Block): number {
  const { format } = block
  if (format.kind !== 'every') {
    return 0
  }

  const last = Math.max(0, format.rounds - 1)
  const inWindow = format.per === 'exercise' ? block.exercises.slice(-1) : block.exercises
  const work = inWindow.reduce(
    (sum, exercise) => sum + amountSeconds(exercise, targetForRound(exercise, last)),
    0,
  )
  return Math.max(0, format.seconds - work)
}

/** Seconds until `next` starts on its own after `previous`, or null when it waits for Start. */
export function transitionSeconds(previous: Block, next: Block): number | null {
  if (!runsOnTheClock(previous) || !runsOnTheClock(next)) {
    return null
  }

  if (next.exercises.some((exercise) => exercise.warmup.length > 0)) {
    return null
  }

  if (next.exercises.some((exercise) => !catalogExercise(exercise.ref))) {
    return null
  }

  const atHand = blockEquipment(previous)
  const ready = blockEquipment(next).every(
    (id) => atHand.includes(id) && !SET_UP_EQUIPMENT.includes(id),
  )
  if (!ready) {
    return null
  }

  return Math.max(MIN_BLOCK_LEAD_IN_SECONDS, BLOCK_CHANGEOVER_SECONDS - spareSeconds(previous))
}

/** Seconds a block takes to hand over to the next one when it waits for Start. */
export function changeoverSeconds(block: Block): number {
  return Math.max(0, BLOCK_CHANGEOVER_SECONDS - spareSeconds(block))
}
