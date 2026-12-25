import type { ExerciseAnimation } from '../exerciseAnimation'

// Face down, push up fast, bring both feet under the body through the air and
// land in a low side-on surf stance with the arms out; then back down.
export const surfPopUp: ExerciseAnimation = {
  catalogId: 'surf-pop-up',
  frames: 120,
  keys: [
    // Lying face down, hands beside the lower ribs.
    {
      t: 0.0,
      hip: [0, 0.13],
      lean: [92, 0],
      hands: [-0.36, 0.06],
      feet: [0.82, 0.06],
      foot: 160,
      wrist: 0,
    },
    { t: 0.06 },
    // Fast push: the arms extend and the hips follow, the hands stay planted.
    { t: 0.12, hip: [0.02, 0.3], lean: [78, -8], feet: [0.84, 0.17], foot: 140 },
    { t: 0.17, hip: [0.04, 0.45], lean: [74, 0], feet: [0.8, 0.2], foot: 80 },
    // Hips lift and the feet travel together under the body, clear of the floor.
    {
      t: 0.22,
      hip: [0.02, 0.45],
      lean: [74, 0],
      hands: [-0.37, 0.08],
      feet: [0.4, 0.28],
      foot: 55,
    },
    {
      t: 0.27,
      hip: [-0.02, 0.55],
      lean: [60, 6],
      hands: [-0.4, 0.22],
      feet: { L: [-0.24, 0.22], R: [0.14, 0.22] },
      foot: 30,
    },
    // Landed: feet apart, both knees bent and well clear of the floor, trunk forward, arms out.
    {
      t: 0.33,
      hip: [0.04, 0.68],
      lean: [32, 10],
      hands: { L: [-0.66, 0.98], R: [0.3, 0.98] },
      feet: { L: [-0.32, 0.09], R: [0.14, 0.09] },
      foot: 0,
    },
    { t: 0.58 },
    // Return: hands down, feet step back, lower.
    {
      t: 0.67,
      hip: [-0.02, 0.55],
      lean: [60, 6],
      hands: [-0.4, 0.22],
      feet: { L: [-0.24, 0.22], R: [0.14, 0.22] },
      foot: 30,
    },
    {
      t: 0.73,
      hip: [0.02, 0.45],
      lean: [74, 0],
      hands: [-0.37, 0.08],
      feet: [0.4, 0.28],
      foot: 55,
    },
    { t: 0.79, hip: [0.04, 0.45], lean: [74, 0], hands: [-0.36, 0.06], feet: [0.8, 0.2], foot: 80 },
    { t: 0.84, hip: [0.02, 0.3], lean: [78, -8], feet: [0.84, 0.17], foot: 140 },
    { t: 0.94, hip: [0, 0.13], lean: [92, 0], feet: [0.82, 0.06], foot: 160 },
  ],
}
