import type { ExerciseAnimation } from '../exerciseAnimation'

export const russianTwist: ExerciseAnimation = {
  catalogId: 'russian-twist',
  frames: 96,
  keys: [
    {
      // V-sit: torso leaned back, feet off the floor, hands together at the chest.
      t: 0.0,
      hip: [0, 0.12],
      lean: [-25, -25],
      hands: [-0.15, 0.55],
      feet: [-0.6, 0.5],
      armBend: -1,
      legBend: -1,
      twist: 0,
    },
    { t: 0.25, twist: 55 },
    { t: 0.5, twist: 0 },
    { t: 0.75, twist: -55 },
  ],
}
