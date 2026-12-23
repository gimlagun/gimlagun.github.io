import type { ExerciseAnimation } from '../exerciseAnimation'

export const floorPress: ExerciseAnimation = {
  catalogId: 'floor-press',
  frames: 60,
  keys: [
    {
      // Lying on the floor, knees bent, bar locked out over the chest.
      t: 0.0,
      hip: [0, 0.12],
      lean: [85, 5],
      feet: { L: [0.4, 0.09], R: [0.32, 0.09] },
      foot: 180,
      legBend: 1,
      hands: [-0.45, 0.66],
      bar: [-0.45, 0.66],
      armBend: -1,
    },
    // Upper arms rest on the floor, bar a hand above the chest.
    { t: 0.45, hands: [-0.35, 0.3], bar: [-0.35, 0.3] },
    { t: 0.55, hands: [-0.35, 0.3], bar: [-0.35, 0.3] },
  ],
}
