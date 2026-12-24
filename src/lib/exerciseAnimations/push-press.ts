import type { ExerciseAnimation } from '../exerciseAnimation'

export const pushPress: ExerciseAnimation = {
  catalogId: 'push-press',
  frames: 60,
  keys: [
    // Bar racked on the front of the shoulders.
    { t: 0.0, hip: [0, 0.92], feet: [0, 0.09], hands: [-0.18, 1.3], bar: [-0.18, 1.3] },
    // A short dip, the bar riding down with the shoulders.
    { t: 0.12, hip: [0.04, 0.8], hands: [-0.18, 1.18], bar: [-0.18, 1.18] },
    // Drive the legs, the bar leaving the shoulders.
    { t: 0.22, hip: [0, 0.98], feet: [0, 0.12], foot: 40, hands: [-0.12, 1.6], bar: [-0.12, 1.6] },
    // Lockout overhead.
    {
      t: 0.34,
      hip: [0, 0.92],
      feet: [0, 0.09],
      foot: 0,
      lean: [-6, 0],
      hands: [-0.02, 1.88],
      bar: [-0.02, 1.88],
    },
    { t: 0.5 },
    // Lowered back to the shoulders.
    {
      t: 0.75,
      lean: [0, 0],
      hands: [-0.18, 1.3],
      bar: [-0.18, 1.3],
    },
  ],
}
