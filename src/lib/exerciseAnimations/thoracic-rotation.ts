import type { ExerciseAnimation } from '../exerciseAnimation'

export const thoracicRotation: ExerciseAnimation = {
  catalogId: 'thoracic-rotation',
  frames: 96,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.5],
      lean: [90, 0],
      hands: { L: [-0.45, 0.06], R: [-0.3, 0.9] },
      feet: [0.43, 0.06],
    },
    { t: 0.5, hands: { L: [-0.3, 0.9], R: [-0.45, 0.06] } },
  ],
}
