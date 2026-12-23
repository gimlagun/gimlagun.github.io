import type { ExerciseAnimation } from '../exerciseAnimation'

export const externalRotation: ExerciseAnimation = {
  catalogId: 'external-rotation',
  frames: 48,
  view: 'front',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      hands: [0.04, 1.0],
      armAbduct: { L: -30, R: -30 },
    },
    { t: 0.45, armAbduct: { L: 50, R: 50 } },
    { t: 0.55, armAbduct: { L: 50, R: 50 } },
  ],
}
