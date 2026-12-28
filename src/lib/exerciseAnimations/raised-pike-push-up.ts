import type { ExerciseAnimation } from '../exerciseAnimation'

export const raisedPikePushUp: ExerciseAnimation = {
  catalogId: 'raised-pike-push-up',
  frames: 48,
  props: [{ kind: 'box', at: [0.5, 0], height: 0.34, width: 0.5 }],
  keys: [
    {
      t: 0.0,
      hip: [-0.1, 1.05],
      lean: [140, 10],
      hands: [-0.36, 0.06],
      feet: [0.4, 0.46],
      foot: 40,
      wrist: 0,
    },
    { t: 0.5, hip: [-0.07, 0.8], lean: [145, 15] },
    { t: 0.6, hip: [-0.07, 0.8], lean: [145, 15] },
  ],
}
