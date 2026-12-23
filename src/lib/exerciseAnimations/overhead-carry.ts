import type { ExerciseAnimation } from '../exerciseAnimation'

export const overheadCarry: ExerciseAnimation = {
  catalogId: 'overhead-carry',
  frames: 24,
  load: 'dumbbell',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      hands: { L: [-0.02, 1.82], R: [-0.02, 1.82] },
      feet: { L: [-0.12, 0.18], R: [0.08, 0.09] },
    },
    { t: 0.5, hip: [0, 0.92], feet: { L: [0.08, 0.09], R: [-0.12, 0.18] } },
  ],
}
