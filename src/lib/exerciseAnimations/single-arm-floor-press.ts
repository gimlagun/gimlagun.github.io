import type { ExerciseAnimation } from '../exerciseAnimation'

export const singleArmFloorPress: ExerciseAnimation = {
  catalogId: 'single-arm-floor-press',
  frames: 72,
  load: 'dumbbell-end',
  loadSide: 'L',
  keys: [
    {
      // Lying on the floor, knees bent, one dumbbell locked out over the chest
      // while the other hand rests on the floor.
      t: 0.0,
      hip: [0, 0.12],
      lean: [85, 5],
      feet: { L: [0.4, 0.09], R: [0.32, 0.09] },
      foot: 180,
      legBend: 1,
      hands: { L: [-0.45, 0.66], R: [0.07, 0.07] },
      armBend: -1,
      wrist: { L: 'follow', R: 180 },
    },
    // Upper arm rests on the floor, forearm upright.
    { t: 0.45, hands: { L: [-0.26, 0.36], R: [0.07, 0.07] } },
    { t: 0.55 },
  ],
}
