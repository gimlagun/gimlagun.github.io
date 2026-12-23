import type { ExerciseAnimation } from '../exerciseAnimation'

export const archerPushUp: ExerciseAnimation = {
  catalogId: 'archer-push-up',
  frames: 48,
  keys: [
    {
      t: 0,
      hip: [-0.215, 0.381],
      lean: [67, 0],
      // The working arm's hand sits closer, so it folds first as the body
      // lowers and the other arm stays long.
      hands: { L: [-0.6, 0.06], R: [-0.45, 0.06] },
      feet: [0.55, 0.06],
      foot: 160,
      wrist: 0,
    },
    { t: 0.5, hip: [-0.24, 0.24], lean: [78, 0], twist: 20 },
    { t: 0.6, hip: [-0.24, 0.24], lean: [78, 0], twist: 20 },
  ],
}
