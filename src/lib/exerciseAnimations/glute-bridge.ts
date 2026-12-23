import type { ExerciseAnimation } from '../exerciseAnimation'

export const gluteBridge: ExerciseAnimation = {
  catalogId: 'glute-bridge',
  frames: 60,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.16],
      lean: [100, 0],
      hands: [0.22, 0.06],
      feet: [0.18, 0.09],
      foot: 180,
      wrist: 180,
      legBend: 1,
    },
    { t: 0.5, hip: [0, 0.4], lean: [120, 0] },
    { t: 0.6, hip: [0, 0.4], lean: [120, 0] },
  ],
}
