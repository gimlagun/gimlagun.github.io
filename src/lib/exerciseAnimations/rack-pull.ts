import type { ExerciseAnimation } from '../exerciseAnimation'

export const rackPull: ExerciseAnimation = {
  catalogId: 'rack-pull',
  frames: 72,
  barInHands: true,
  // The arms are driven by angle so they hang straight through the whole pull.
  keys: [
    // Bar resting on the pins just below the knee: partial range of motion.
    {
      t: 0,
      hip: [0.17, 0.678],
      lean: [40, 6],
      feet: [0, 0.09],
      armAngle: 7.8,
      elbowAngle: 0,
      foot: 0,
    },
    { t: 0.2, hip: [0.1, 0.745], lean: [24, 4], armAngle: 3.3 },
    // Lockout: hips and knees extended, shoulders back.
    { t: 0.4, hip: [0, 0.92], lean: [-2, 0], armAngle: -9.2 },
    { t: 0.55, hip: [0, 0.92], lean: [-2, 0], armAngle: -9.2 },
    { t: 0.75, hip: [0.1, 0.745], lean: [24, 4], armAngle: 3.3 },
    { t: 0.92, hip: [0.17, 0.678], lean: [40, 6], armAngle: 7.8 },
  ],
}
