import type { ExerciseAnimation } from '../exerciseAnimation'

export const inchworm: ExerciseAnimation = {
  catalogId: 'inchworm',
  frames: 192,
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0.02, 0.86] },
    // Fold at the hips with the legs nearly straight and put the hands down.
    { t: 0.06, hip: [0.05, 0.9], lean: [40, 25], hands: [-0.2, 0.7] },
    { t: 0.16, hip: [0.06, 0.88], lean: [125, 20], hands: [-0.35, 0.06] },
    // Walk out: the hips stay high and come down along an arc as the heels rise.
    {
      t: 0.21,
      hip: [-0.28, 0.87],
      lean: [120, 22],
      hands: [-0.63, 0.06],
      feet: [-0.02, 0.115],
      foot: 18,
    },
    {
      t: 0.26,
      hip: [-0.52, 0.82],
      lean: [115, 25],
      hands: [-0.9, 0.06],
      feet: [-0.04, 0.14],
      foot: 35,
    },
    {
      t: 0.35,
      hip: [-0.77, 0.65],
      lean: [90, 20],
      hands: [-1.2, 0.06],
      feet: [-0.09, 0.17],
      foot: 60,
    },
    {
      t: 0.44,
      hip: [-0.889, 0.451],
      lean: [71.6, 0],
      hands: [-1.325, 0.06],
      feet: [-0.105, 0.19],
      foot: 70,
    },
    { t: 0.52 },
    // And walk back.
    {
      t: 0.61,
      hip: [-0.77, 0.65],
      lean: [90, 20],
      hands: [-1.2, 0.06],
      feet: [-0.09, 0.17],
      foot: 60,
    },
    {
      t: 0.7,
      hip: [-0.52, 0.82],
      lean: [115, 25],
      hands: [-0.9, 0.06],
      feet: [-0.04, 0.14],
      foot: 35,
    },
    {
      t: 0.75,
      hip: [-0.28, 0.87],
      lean: [120, 22],
      hands: [-0.63, 0.06],
      feet: [-0.02, 0.115],
      foot: 18,
    },
    { t: 0.8, hip: [0.06, 0.88], lean: [125, 20], hands: [-0.35, 0.06], feet: [0, 0.09], foot: 0 },
    // The hands swing up with the torso as it stands.
    { t: 0.9, hip: [0.05, 0.9], lean: [40, 25], hands: [-0.2, 0.78] },
  ],
}
