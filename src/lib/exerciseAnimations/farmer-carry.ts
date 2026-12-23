import type { ExerciseAnimation } from '../exerciseAnimation'

export const farmerCarry: ExerciseAnimation = {
  catalogId: 'farmer-carry',
  frames: 24,
  load: 'dumbbell',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [3, 0],
      hands: { L: [0, 0.84], R: [0, 0.84] },
      feet: { L: [-0.12, 0.18], R: [0.08, 0.09] },
    },
    { t: 0.5, hip: [0, 0.94], feet: { L: [0.08, 0.09], R: [-0.12, 0.18] } },
  ],
}
