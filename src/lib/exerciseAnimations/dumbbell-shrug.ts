import type { ExerciseAnimation } from '../exerciseAnimation'

export const dumbbellShrug: ExerciseAnimation = {
  catalogId: 'dumbbell-shrug',
  frames: 48,
  view: 'front',
  load: 'dumbbell',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      armAbduct: 8,
      armAngle: 0,
      elbowAngle: 0,
      shrug: -0.02,
    },
    // Shoulders rise toward the ears while the arms stay straight.
    { t: 0.4, shrug: 0.1 },
    { t: 0.6, shrug: 0.1 },
  ],
}
