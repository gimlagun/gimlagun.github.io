import type { ExerciseAnimation } from '../exerciseAnimation'

export const reverseCrunch: ExerciseAnimation = {
  catalogId: 'reverse-crunch',
  frames: 84,
  keys: [
    {
      // Lying on the back, hands flat on the floor, knees over the hips.
      t: 0.0,
      hip: [0, 0.14],
      lean: [93, 0],
      hands: [0.06, 0.05],
      feet: [0.43, 0.5],
      armBend: 1,
      legBend: 1,
      foot: 180,
      wrist: 0,
    },
    // The knees curl toward the chest and the pelvis rolls off the floor: the
    // lower spine flexes while the chest and shoulders stay down.
    { t: 0.45, hip: [-0.06, 0.29], lean: [132, -39], feet: [0.1, 0.7] },
    { t: 0.55, hip: [-0.06, 0.29], lean: [132, -39], feet: [0.1, 0.7] },
  ],
}
