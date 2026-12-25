// What a file in `scenes/` is made of.
import { findExerciseAnimation, type ExerciseAnimation } from '@/lib/exerciseAnimation'
import type { Body } from './body'
import type { Camera } from './draw'
import type { LiftHints } from './equipment/types'
import { lift, liftFront, type StanceHints } from './lift'
import { perform, type Movement } from './perform'

export type CharacterScene = {
  /** The body at a loop time in [0, 1]. */
  body: (t: number) => Body
  camera: Camera
  /** Loop time of the most telling pose, shown when motion is reduced. */
  still: number
  /** x of the face of a wall that the figure works against. */
  wall?: number
  /** The mannequin animation that the body is converted from, if it is not authored. */
  source?: ExerciseAnimation
}

type View = Omit<CharacterScene, 'body' | 'source'>

/** A movement written for the character, for exercises that turn. */
export const authored = (movement: Movement, view: View): CharacterScene => ({
  ...view,
  body: (t) => perform(movement, t),
})

/** The mannequin's own side or front animation, given depth. */
export function converted(
  animation: ExerciseAnimation,
  { hints, ...view }: View & { hints?: LiftHints & StanceHints },
): CharacterScene {
  const toBody = animation.view === 'front' ? liftFront : lift
  return { ...view, source: animation, body: (t) => toBody(animation, t, hints) }
}

/** The mannequin animation of an exercise that is known to have one. */
export function animationOf(catalogId: string): ExerciseAnimation {
  const animation = findExerciseAnimation(catalogId)
  if (!animation) {
    throw new Error(`No animation to convert: ${catalogId}`)
  }
  return animation
}
