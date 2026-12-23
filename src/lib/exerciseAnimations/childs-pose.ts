import type { ExerciseAnimation } from '../exerciseAnimation'

export const childsPose: ExerciseAnimation = {
  catalogId: 'childs-pose',
  frames: 120,
  keys: [
    {
      t: 0.0,
      hip: [0.43, 0.22],
      lean: [93, 15],
      hands: [-0.54, 0.05],
      feet: [0.5, 0.06],
      foot: 180,
      wrist: 0,
    },
    // A breath in lifts the back a little; hands and forehead stay down.
    { t: 0.5, hip: [0.43, 0.23], lean: [89, 18] },
  ],
}
