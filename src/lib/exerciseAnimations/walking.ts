import type { ExerciseAnimation } from '../exerciseAnimation'
import { walkCycle } from './walk-cycle'

export const walking: ExerciseAnimation = {
  catalogId: 'walking',
  frames: 26,
  keys: walkCycle({ lean: [2, 0], hands: null, hipRise: -0.01 }).map((key, index) => ({
    ...key,
    // Each arm swings with the opposite leg.
    armAngle: [{ L: 22, R: -22 }, 0, { L: -22, R: 22 }, 0][index],
    elbowAngle: -18,
  })),
}
