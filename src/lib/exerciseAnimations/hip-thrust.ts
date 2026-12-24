import type { ExerciseAnimation } from '../exerciseAnimation'

export const hipThrust: ExerciseAnimation = {
  catalogId: 'hip-thrust',
  frames: 60,
  props: [{ kind: 'bench', at: [-0.6, 0.42], length: 0.4 }],
  keys: [
    // Upper back on the bench, hips low, bar across the hips.
    {
      t: 0.0,
      hip: [-0.02, 0.2],
      lean: [55, 0],
      feet: [0.42, 0.09],
      hands: [0, 0.32],
      bar: [0, 0.32],
      // Faces the other way from a standing figure, so flat toes point to +x.
      foot: 180,
      legBend: 1,
    },
    // Top: hips fully extended, torso and thighs level, shins vertical.
    { t: 0.45, hip: [0, 0.5], lean: [95, 0], hands: [0, 0.62], bar: [0, 0.62] },
    { t: 0.6, hip: [0, 0.5], lean: [95, 0], hands: [0, 0.62], bar: [0, 0.62] },
  ],
}
