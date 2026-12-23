import type { ExerciseAnimation } from '../exerciseAnimation'

export const childsPose: ExerciseAnimation = {
  catalogId: 'childs-pose',
  frames: 120,
  keys: [
    {
      t: 0.0,
      hip: [0.28, 0.36],
      lean: [100, -10],
      hands: [-0.5, 0.06],
      feet: [0.5, 0.06],
      foot: 180,
      wrist: 0,
    },
    { t: 0.5, hip: [0.3, 0.38], lean: [102, -10], hands: [-0.52, 0.06] },
  ],
}
