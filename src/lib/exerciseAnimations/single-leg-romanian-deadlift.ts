import type { ExerciseAnimation } from '../exerciseAnimation'

export const singleLegRomanianDeadlift: ExerciseAnimation = {
  catalogId: 'single-leg-romanian-deadlift',
  frames: 72,
  load: 'dumbbell-end',
  // The arms are driven by angle so they hang straight through the whole pull.
  keys: [
    {
      t: 0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: { L: [0, 0.09], R: [0.03, 0.09] },
      armAngle: 2.1,
      elbowAngle: 0,
    },
    {
      t: 0.45,
      hip: [0.22, 0.859],
      lean: [65, 20],
      feet: { L: [0, 0.09], R: [0.82, 0.35] },
      armAngle: 12.6,
    },
    {
      t: 0.55,
      hip: [0.22, 0.859],
      lean: [65, 20],
      feet: { L: [0, 0.09], R: [0.82, 0.35] },
      armAngle: 12.6,
    },
  ],
}
