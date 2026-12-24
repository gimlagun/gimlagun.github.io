import type { ExerciseAnimation } from '../exerciseAnimation'

export const archerPushUp: ExerciseAnimation = {
  catalogId: 'archer-push-up',
  frames: 48,
  keys: [
    {
      t: 0,
      hip: [-0.198, 0.428],
      lean: [73.2, 0],
      // The working arm's hand sits closer, so it folds first as the body
      // lowers and the other arm stays long.
      hands: { L: [-0.6, 0.06], R: [-0.45, 0.06] },
      feet: [0.593, 0.19],
      foot: 70,
      wrist: 0,
    },
    { t: 0.5, hip: [-0.228, 0.284], lean: [83.5, 0], twist: 20 },
    { t: 0.6, hip: [-0.228, 0.284], lean: [83.5, 0], twist: 20 },
  ],
}
