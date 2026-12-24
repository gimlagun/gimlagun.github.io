import type { ExerciseAnimation } from '../exerciseAnimation'

export const kettlebellRow: ExerciseAnimation = {
  catalogId: 'kettlebell-row',
  frames: 48,
  load: 'kettlebell',
  loadSide: 'L',
  loadUpright: true,
  keys: [
    // Split stance, the free hand on the front thigh and the back flat.
    {
      t: 0.0,
      hip: [0.12, 0.8],
      lean: [55, 8],
      feet: { L: [0.4, 0.13], R: [-0.16, 0.09] },
      foot: { L: 25, R: 0 },
      hands: { L: [-0.27, 0.53], R: [-0.16, 0.58] },
    },
    // Bell to the hip, elbow close.
    { t: 0.45, hands: { L: [-0.02, 0.8], R: [-0.16, 0.58] } },
    { t: 0.55, hands: { L: [-0.02, 0.8], R: [-0.16, 0.58] } },
  ],
}
