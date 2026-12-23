import type { ExerciseAnimation } from '../exerciseAnimation'

export const reverseCrunch: ExerciseAnimation = {
  catalogId: 'reverse-crunch',
  frames: 90,
  keys: [
    {
      // Lying on the back, hands flat on the floor, knees over the hips.
      t: 0.0,
      hip: [0, 0.14],
      lean: [93, 0],
      hands: [-0.05, 0.05],
      feet: [0.43, 0.5],
      armBend: -1,
      legBend: 1,
      foot: 180,
      wrist: 0,
    },
    // The knees curl toward the chest and the hips peel off the floor.
    { t: 0.45, hip: [0.06, 0.34], lean: [100, 0], feet: [0.05, 0.6] },
    { t: 0.55, hip: [0.06, 0.34], lean: [100, 0], feet: [0.05, 0.6] },
  ],
}
