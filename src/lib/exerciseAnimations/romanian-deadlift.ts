import type { ExerciseAnimation } from '../exerciseAnimation'

export const romanianDeadlift: ExerciseAnimation = {
  catalogId: 'romanian-deadlift',
  frames: 72,
  barInHands: true,
  // The arms are driven by angle so they hang straight through the whole pull.
  keys: [
    { t: 0, hip: [0, 0.92], lean: [4, 2], feet: [0, 0.09], armAngle: 4.3, elbowAngle: 0 },
    { t: 0.45, hip: [0.18, 0.795], lean: [40, 10], armAngle: 0.4 },
    { t: 0.55, hip: [0.18, 0.795], lean: [40, 10], armAngle: 0.4 },
  ],
}
