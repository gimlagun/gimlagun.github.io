import type { ExerciseAnimation } from '../exerciseAnimation'

export const singleLegGluteBridge: ExerciseAnimation = {
  catalogId: 'single-leg-glute-bridge',
  frames: 72,
  keys: [
    {
      t: 0,
      hip: [0, 0.18],
      // Lying on the back with one foot planted and the free leg extended
      // along the floor.
      lean: [95, 0],
      hands: [0.04, 0.05],
      feet: { L: [0.18, 0.09], R: [0.72, 0.09] },
      foot: 180,
      wrist: 180,
      legBend: 1,
    },
    // The hips lift, and the free leg with them, while the upper back, head
    // and arms stay put.
    { t: 0.5, hip: [-0.17, 0.4], lean: [165, -63], feet: { L: [0.18, 0.09], R: [0.6, 0.25] } },
    { t: 0.6, hip: [-0.17, 0.4], lean: [165, -63], feet: { L: [0.18, 0.09], R: [0.6, 0.25] } },
  ],
}
