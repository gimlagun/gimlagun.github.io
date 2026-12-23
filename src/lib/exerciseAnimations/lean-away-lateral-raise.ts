import type { ExerciseAnimation } from '../exerciseAnimation'

export const leanAwayLateralRaise: ExerciseAnimation = {
  catalogId: 'lean-away-lateral-raise',
  frames: 48,
  view: 'front',
  load: 'dumbbell-end',
  keys: [
    // Holding a post with one hand, body leaning away from it.
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      leanSide: -12,
      feet: [0, 0.09],
      hands: { L: [0, 0.84], R: [0.15, 1.75] },
    },
    { t: 0.45, hands: { L: [-0.05, 1.2], R: [0.15, 1.75] }, armAbduct: { L: 70, R: 30 } },
    { t: 0.55, hands: { L: [-0.05, 1.2], R: [0.15, 1.75] }, armAbduct: { L: 70, R: 30 } },
  ],
}
