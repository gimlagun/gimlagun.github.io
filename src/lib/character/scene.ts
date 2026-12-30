// What a file in `scenes/` is made of.
import { findExerciseAnimation, type ExerciseAnimation } from '@/lib/exerciseAnimation'
import type { Body } from './body'
import type { Camera } from './draw'
import type { LiftHints } from './equipment/types'
import { lift, liftFront, type BodyHints } from './lift'
import { perform, type Movement } from './perform'

/** From one loop time to another. */
export type Part = [from: number, to: number]

export type CharacterScene = {
  /** The body at a loop time in [0, 1]. */
  body: (t: number) => Body
  camera: Camera
  /** Loop time of the most telling pose, shown when motion is reduced. */
  still: number
  /** x of the face of a wall that the figure works against. */
  wall?: number
  /**
   * For holds: getting into position, being there and getting out. `work` repeats for as long as the
   * hold lasts, once every `workSeconds`, so it has to end as it starts.
   * `then` has the positions that follow `work` in stretches with several: they share the time, and what lies
   * between two of them is the way from one to the next.
   */
  parts?: { enter: Part; work: Part; then?: Part[]; exit: Part; workSeconds: number }
  /** Repetitions in one loop. Written also when it is 1; an exercise that alternates has 2. */
  reps?: number
  /** Loop time where a set of repetitions begins and the figure waits, when it is not 0. */
  start?: number
  /**
   * The side that works or is stretched, as the workout names it. `both`: the loop does one and then
   * the other. The picture is mirrored for the side it does not show.
   */
  shows?: 'left' | 'right' | 'both'
  /** The movement data that the body is converted from, if it is not authored. */
  source?: ExerciseAnimation
}

/** The parts of a loop that gets into position, holds it during `work` and gets out until it ends. */
export const heldDuring = ([from, to]: Part, workSeconds: number): CharacterScene['parts'] => ({
  enter: [0, from],
  work: [from, to],
  exit: [to, 1],
  workSeconds,
})

type View = Omit<CharacterScene, 'body' | 'source'>

/** A movement written for the character, for exercises that turn. */
export const authored = (movement: Movement, view: View): CharacterScene => ({
  ...view,
  body: (t) => perform(movement, t),
})

/** The flat side or front movement data of an exercise, given depth. */
export function converted(
  animation: ExerciseAnimation,
  { hints, ...view }: View & { hints?: LiftHints & BodyHints },
): CharacterScene {
  const toBody = animation.view === 'front' ? liftFront : lift
  return { ...view, source: animation, body: (t) => toBody(animation, t, hints) }
}

/** The movement data of an exercise that is known to have it. */
export function animationOf(catalogId: string): ExerciseAnimation {
  const animation = findExerciseAnimation(catalogId)
  if (!animation) {
    throw new Error(`No animation to convert: ${catalogId}`)
  }
  return animation
}
