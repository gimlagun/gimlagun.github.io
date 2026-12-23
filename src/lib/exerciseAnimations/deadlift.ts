import type { ExerciseAnimation } from '../exerciseAnimation'

export const deadlift: ExerciseAnimation = {
  catalogId: 'deadlift',
  frames: 72,
  barInHands: true,
  // The arms are driven by angle so they hang straight through the whole pull.
  keys: [
    // Setup: shoulders over the bar, hips back, shins against the bar.
    {
      t: 0,
      hip: [0.25, 0.523],
      lean: [60, 0],
      feet: [0, 0.09],
      armAngle: 8.3,
      elbowAngle: 0,
      foot: 0,
    },
    // Legs drive: hips rise faster than the bar.
    { t: 0.12, hip: [0.2, 0.595], lean: [52, 6], armAngle: 11.4 },
    // Bar at the knee, torso still inclined.
    { t: 0.28, hip: [0.15, 0.686], lean: [38, 6], armAngle: 8.7 },
    // Hips extend, bar along the thighs.
    { t: 0.38, hip: [0.08, 0.798], lean: [22, 4], armAngle: 3.9 },
    // Lockout.
    { t: 0.48, hip: [0, 0.92], lean: [-2, 0], armAngle: -9.2 },
    { t: 0.58, hip: [0, 0.92], lean: [-2, 0], armAngle: -9.2 },
    // Descent: hips back first, then the knees bend as the bar passes them.
    { t: 0.68, hip: [0.06, 0.826], lean: [18, 4], armAngle: 2.9 },
    { t: 0.78, hip: [0.13, 0.687], lean: [34, 6], armAngle: 8.1 },
    { t: 0.88, hip: [0.2, 0.594], lean: [50, 6], armAngle: 10.3 },
    { t: 0.96, hip: [0.25, 0.531], lean: [58, 0], armAngle: 7.5 },
  ],
}
