import type { ExerciseAnimation } from '../exerciseAnimation'

export const pseudoPlanchePushUp: ExerciseAnimation = {
  catalogId: 'pseudo-planche-push-up',
  frames: 48,
  keys: [
    {
      t: 0,
      hip: [-0.15, 0.42],
      lean: [75, 0],
      // Shoulders leaned well past the hands, the planche position.
      hands: [-0.35, 0.06],
      feet: [0.55, 0.06],
      foot: 160,
      wrist: 0,
      scapula: 0.02,
    },
    { t: 0.5, hip: [-0.18, 0.28], lean: [82, 0], scapula: 0.05 },
    { t: 0.6, hip: [-0.18, 0.28], lean: [82, 0], scapula: 0.05 },
  ],
}
