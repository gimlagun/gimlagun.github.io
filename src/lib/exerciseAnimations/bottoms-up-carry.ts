import type { ExerciseAnimation } from '../exerciseAnimation'

export const bottomsUpCarry: ExerciseAnimation = {
  catalogId: 'bottoms-up-carry',
  frames: 24,
  load: 'kettlebell',
  loadSide: 'L',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [2, 0],
      hands: { L: [-0.18, 1.39], R: [0, 0.86] },
      feet: { L: [-0.12, 0.18], R: [0.08, 0.09] },
    },
    { t: 0.5, hip: [0, 0.92], feet: { L: [0.08, 0.09], R: [-0.12, 0.18] } },
  ],
}
