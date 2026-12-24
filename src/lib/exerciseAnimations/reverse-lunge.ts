import type { ExerciseAnimation } from '../exerciseAnimation'

export const reverseLunge: ExerciseAnimation = {
  catalogId: 'reverse-lunge',
  frames: 72,
  keys: [
    // L is the front foot and stays planted; R steps back.
    { t: 0.0, hip: [-0.2, 0.92], lean: [0, 0], feet: { L: [-0.2, 0.09], R: [-0.2, 0.09] } },
    {
      t: 0.15,
      foot: { L: 0, R: 40 },
      hip: [-0.2, 0.86],
      feet: { L: [-0.2, 0.09], R: [0.15, 0.2] },
    },
    // Bottom: front thigh about parallel, back knee just above the floor.
    {
      t: 0.35,
      foot: { L: 0, R: 70 },
      hip: [0.0, 0.54],
      lean: [8, 2],
      feet: { L: [-0.22, 0.09], R: [0.4, 0.19] },
    },
    { t: 0.5, hip: [0.0, 0.54], lean: [8, 2] },
    // Push through the front heel and bring the back foot in.
    {
      t: 0.65,
      foot: { L: 0, R: 40 },
      hip: [-0.14, 0.78],
      lean: [3, 0],
      feet: { L: [-0.2, 0.09], R: [0.12, 0.2] },
    },
    {
      t: 0.8,
      foot: { L: 0, R: 0 },
      hip: [-0.2, 0.92],
      lean: [0, 0],
      feet: { L: [-0.2, 0.09], R: [-0.2, 0.09] },
    },
  ],
}
