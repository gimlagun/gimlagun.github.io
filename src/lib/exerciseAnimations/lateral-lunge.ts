import type { ExerciseAnimation } from '../exerciseAnimation'

export const lateralLunge: ExerciseAnimation = {
  catalogId: 'lateral-lunge',
  frames: 72,
  view: 'front',
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09] },
    {
      t: 0.4,
      hip: [0, 0.6],
      legAbduct: { L: 52, R: 6 },
      feet: { L: [0, -0.23], R: [0, 0.09] },
      lean: [10, 4],
    },
    {
      t: 0.55,
      hip: [0, 0.6],
      legAbduct: { L: 52, R: 6 },
      feet: { L: [0, -0.23], R: [0, 0.09] },
      lean: [10, 4],
    },
  ],
}
