import type { ExerciseAnimation } from '../exerciseAnimation'

export const crossBodyShoulderStretch: ExerciseAnimation = {
  catalogId: 'cross-body-shoulder-stretch',
  frames: 96,
  view: 'front',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      hands: { L: [-0.2, 1.2], R: [-0.25, 1.1] },
      armAbduct: { L: -80, R: 15 },
    },
    { t: 0.4, armAbduct: { L: -88, R: 15 }, leanSide: 3 },
    { t: 0.55, armAbduct: { L: -88, R: 15 }, leanSide: 3 },
  ],
}
