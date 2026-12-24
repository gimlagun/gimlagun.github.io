import type { ExerciseAnimation, Vec2 } from '../exerciseAnimation'
import { AIR_BIKE_LEVER_PIVOT, pedalling } from './pedalling'

const LEVER_LENGTH = 0.68

/** Grip of a lever tilted back from upright by `degrees`. */
function grip(degrees: number): Vec2 {
  const tilt = (degrees * Math.PI) / 180
  return [
    AIR_BIKE_LEVER_PIVOT[0] + LEVER_LENGTH * Math.sin(tilt),
    AIR_BIKE_LEVER_PIVOT[1] + LEVER_LENGTH * Math.cos(tilt),
  ]
}

// Seated with the torso leaned forward; the levers pump back and forth with the legs.
export const assaultBike: ExerciseAnimation = {
  catalogId: 'assault-bike',
  frames: 24,
  props: [{ kind: 'airBike' }],
  keys: pedalling({
    frames: 24,
    lean: [35, 5],
    hands: (angle) => ({
      L: grip(11 - 8 * Math.cos(angle)),
      R: grip(11 + 8 * Math.cos(angle)),
    }),
  }),
}
