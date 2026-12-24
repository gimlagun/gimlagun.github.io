import type { ExerciseAnimation } from '../exerciseAnimation'

export const singleLegBalance: ExerciseAnimation = {
  catalogId: 'single-leg-balance',
  frames: 120,
  keys: [
    // Hands on the hips, both feet down.
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0.06, 0.99] },
    // One knee lifts to hip height; the standing leg and torso stay still.
    { t: 0.2, feet: { L: [-0.36, 0.46], R: [0, 0.09] }, foot: { L: 10, R: 0 } },
    { t: 0.8 },
  ],
}
