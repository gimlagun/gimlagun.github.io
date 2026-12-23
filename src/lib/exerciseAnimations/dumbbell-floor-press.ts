import type { ExerciseAnimation } from '../exerciseAnimation'

export const dumbbellFloorPress: ExerciseAnimation = {
  catalogId: 'dumbbell-floor-press',
  frames: 60,
  load: 'dumbbell-end',
  keys: [
    {
      // Lying on the floor, knees bent, dumbbells locked out over the chest.
      t: 0.0,
      hip: [0, 0.12],
      lean: [85, 5],
      feet: { L: [0.4, 0.09], R: [0.32, 0.09] },
      foot: 180,
      legBend: 1,
      hands: [-0.45, 0.66],
      armBend: -1,
    },
    // Upper arms rest on the floor, forearms upright.
    { t: 0.45, hands: [-0.26, 0.36] },
    { t: 0.55, hands: [-0.26, 0.36] },
  ],
}
