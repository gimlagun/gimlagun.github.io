import type { ExerciseAnimation } from '../exerciseAnimation'

export const staggeredDumbbellRomanianDeadlift: ExerciseAnimation = {
  catalogId: 'staggered-dumbbell-romanian-deadlift',
  frames: 72,
  load: 'dumbbell-end',
  keys: [
    // The front foot flat, the back foot behind on its toes for balance only.
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [2, 0],
      feet: { L: [0, 0.09], R: [0.24, 0.17] },
      foot: { L: 0, R: 55 },
      armAngle: -7,
      elbowAngle: 0,
    },
    // Hips back over the front leg, weights down the shin.
    { t: 0.45, hip: [0.2, 0.86], lean: [55, 15], armAngle: 12 },
    { t: 0.55 },
  ],
}
