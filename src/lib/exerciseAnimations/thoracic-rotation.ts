import type { ExerciseAnimation } from '../exerciseAnimation'

export const thoracicRotation: ExerciseAnimation = {
  catalogId: 'thoracic-rotation',
  frames: 120,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.5],
      lean: [90, 0],
      hands: { L: [-0.4, 0.15], R: [-0.46, 0.06] },
      feet: [0.43, 0.06],
      twist: -20,
      wrist: 0,
    },
    { t: 0.15, hands: { L: [-0.65, 0.15], R: [-0.46, 0.06] }, twist: -5 },
    { t: 0.3, hands: { L: [-0.8, 0.4], R: [-0.46, 0.06] }, twist: 20 },
    { t: 0.45, hands: { L: [-0.85, 0.7], R: [-0.46, 0.06] }, twist: 45 },
    { t: 0.6, hands: { L: [-0.75, 0.95], R: [-0.46, 0.06] }, twist: 58 },
    { t: 0.75, hands: { L: [-0.8, 0.4], R: [-0.46, 0.06] }, twist: 20 },
    { t: 0.9, hands: { L: [-0.4, 0.15], R: [-0.46, 0.06] }, twist: -20 },
  ],
}
