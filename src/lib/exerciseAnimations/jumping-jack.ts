import type { ExerciseAnimation } from '../exerciseAnimation'

export const jumpingJack: ExerciseAnimation = {
  catalogId: 'jumping-jack',
  frames: 24,
  view: 'front',
  keys: [
    // Feet together, arms at the sides.
    {
      t: 0.0,
      hip: [0, 0.915],
      armAngle: 0,
      elbowAngle: 0,
      armAbduct: 12,
      frontFeet: { L: [0.09, 0.09], R: [-0.09, 0.09] },
    },
    // Off the floor as the legs open.
    { t: 0.25, hip: [0, 0.98], armAbduct: 90, frontFeet: { L: [0.24, 0.16], R: [-0.24, 0.16] } },
    // Land wide with soft knees, hands overhead.
    { t: 0.5, hip: [0, 0.85], armAbduct: 160, frontFeet: { L: [0.4, 0.09], R: [-0.4, 0.09] } },
    { t: 0.75, hip: [0, 0.98], armAbduct: 90, frontFeet: { L: [0.24, 0.16], R: [-0.24, 0.16] } },
  ],
}
