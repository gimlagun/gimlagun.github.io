import type { ExerciseAnimation } from '../exerciseAnimation'

export const sumoDeadlift: ExerciseAnimation = {
  catalogId: 'sumo-deadlift',
  frames: 72,
  barInHands: true,
  // The arms are driven by angle so they hang straight through the whole pull.
  keys: [
    // Wide stance: hips low and close to the bar, torso much more upright than a
    // conventional pull, arms hanging vertically between the knees.
    {
      t: 0,
      hip: [0.12, 0.432],
      lean: [50, 0],
      feet: [0, 0.09],
      armAngle: 19.7,
      elbowAngle: 0,
      foot: 0,
    },
    { t: 0.15, hip: [0.09, 0.505], lean: [44, 4], armAngle: 20.7 },
    { t: 0.3, hip: [0.06, 0.637], lean: [32, 4], armAngle: 15.8 },
    { t: 0.42, hip: [0.02, 0.794], lean: [15, 2], armAngle: 6 },
    // Lockout.
    { t: 0.5, hip: [0, 0.92], lean: [-2, 0], armAngle: -7 },
    { t: 0.6, hip: [0, 0.92], lean: [-2, 0], armAngle: -7 },
    // Lower under control.
    { t: 0.72, hip: [0.06, 0.652], lean: [30, 4], armAngle: 14.3 },
    { t: 0.86, hip: [0.1, 0.505], lean: [44, 2], armAngle: 18.9 },
    { t: 0.96, hip: [0.12, 0.442], lean: [50, 0], armAngle: 19.7 },
  ],
}
