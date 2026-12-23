import type { ExerciseAnimation } from '../exerciseAnimation'

export const legExtension: ExerciseAnimation = {
  catalogId: 'leg-extension',
  frames: 60,
  props: [
    { kind: 'bench', at: [0, 0.4], length: 0.45 },
    { kind: 'bench', at: [0.2, 0.46], angle: 80, length: 0.6 },
  ],
  keys: [
    // Seated, thighs on the seat, shins hanging.
    {
      t: 0.0,
      hip: [0, 0.52],
      lean: [-5, -5],
      feet: [-0.4, 0.1],
      hands: [-0.1, 0.5],
    },
    // Extend the knees until the legs are straight; the thigh stays on the seat.
    { t: 0.12, feet: [-0.615, 0.148] },
    { t: 0.24, feet: [-0.772, 0.305] },
    { t: 0.36, feet: [-0.82, 0.52] },
    { t: 0.55, feet: [-0.82, 0.52] },
    { t: 0.67, feet: [-0.772, 0.305] },
    { t: 0.79, feet: [-0.615, 0.148] },
  ],
}
