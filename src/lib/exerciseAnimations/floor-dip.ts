import type { ExerciseAnimation } from '../exerciseAnimation'

export const floorDip: ExerciseAnimation = {
  catalogId: 'floor-dip',
  frames: 72,
  keys: [
    // Belly up on hands and feet, arms straight behind the back.
    {
      t: 0.0,
      hip: [-0.16, 0.335],
      lean: [-60, 0],
      hands: [0.3, 0.06],
      feet: [-0.61, 0.09],
      wrist: 0,
      armBend: 1,
    },
    // The elbows bend back and the body comes down a little.
    { t: 0.5, hip: [-0.16, 0.205] },
    { t: 0.6, hip: [-0.16, 0.205] },
  ],
}
