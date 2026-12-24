import type { ExerciseAnimation } from '../exerciseAnimation'

export const pseudoPlanchePushUp: ExerciseAnimation = {
  catalogId: 'pseudo-planche-push-up',
  frames: 48,
  keys: [
    {
      t: 0,
      hip: [-0.151, 0.415],
      lean: [74.3, 0],
      // Shoulders leaned well past the hands, the planche position.
      hands: [-0.35, 0.06],
      feet: [0.644, 0.19],
      foot: 70,
      wrist: 0,
      scapula: 0.02,
    },
    { t: 0.5, hip: [-0.176, 0.289], lean: [83.1, 0], scapula: 0.05 },
    { t: 0.6, hip: [-0.176, 0.289], lean: [83.1, 0], scapula: 0.05 },
  ],
}
