import type { ExerciseAnimationKey, LimbTargets, Vec2 } from '../exerciseAnimation'

/** Standing hip height for a walking figure, in meters. */
const HIP_HEIGHT = 0.92
/** Reach of the leading and trailing foot at heel strike. Forward is -x. */
const STRIDE = 0.3
const FLOOR = 0.09
/** Height of the swing foot as it passes under the body. */
const SWING_LIFT = 0.24

export type WalkCycleOptions = {
  /** Lower-spine and chest lean in degrees. */
  lean?: ExerciseAnimationKey['lean']
  /** Hand targets at standing height. They rise and sink with the hips, so the
   * arms hold still while walking. */
  hands?: LimbTargets | null
  /** Extra hip height, for loads that change the stance (overhead carry). */
  hipRise?: number
}

/**
 * The shared walking gait: contact, passing, contact, passing. The standing
 * foot stays planted while the other swings through, the hips sink at contact
 * and rise at the passing pose, and the stride is a full step long. Every
 * walking or carrying animation builds its keys from this so they all move the
 * same way; only the hands and the load differ.
 */
export function walkCycle(options: WalkCycleOptions = {}): ExerciseAnimationKey[] {
  const { lean, hands, hipRise = 0 } = options
  const low = HIP_HEIGHT - 0.06 + hipRise
  const high = HIP_HEIGHT + 0.01 + hipRise
  const foot = (x: number, y = FLOOR): Vec2 => [x, y]
  const carried = (hip: number) => {
    if (hands === undefined || hands === null) {
      return hands === undefined ? {} : { hands }
    }
    const lift = ([x, y]: Vec2): Vec2 => [x, y + hip - HIP_HEIGHT - hipRise]
    return {
      hands: Array.isArray(hands) ? lift(hands) : { L: lift(hands.L), R: lift(hands.R) },
    }
  }
  return [
    // Left foot leads, right foot trails: both on the floor.
    {
      t: 0.0,
      hip: [0, low],
      ...(lean === undefined ? {} : { lean }),
      ...carried(low),
      feet: { L: foot(-STRIDE), R: foot(STRIDE) },
    },
    // The right foot swings through under the body.
    {
      t: 0.25,
      hip: [0, high],
      ...carried(high),
      feet: { L: foot(0), R: foot(-0.02, SWING_LIFT) },
    },
    // Right foot leads, left foot trails.
    { t: 0.5, hip: [0, low], ...carried(low), feet: { L: foot(STRIDE), R: foot(-STRIDE) } },
    // The left foot swings through.
    { t: 0.75, hip: [0, high], ...carried(high), feet: { L: foot(-0.02, SWING_LIFT), R: foot(0) } },
  ]
}
