import type { ExerciseAnimation } from '../exerciseAnimation'

export const lungeToPress: ExerciseAnimation = {
  catalogId: 'lunge-to-press',
  frames: 72,
  load: 'dumbbell',
  keys: [
    // Dumbbells at the shoulders, step back into the lunge.
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: { L: [0, 0.09], R: [0, 0.09] },
      hands: [-0.18, 1.32],
    },
    { t: 0.2, hip: [0.02, 0.54], feet: { L: [0.05, 0.09], R: [-0.62, 0.09] } },
    // Drive up and press as the back foot returns.
    { t: 0.45, hip: [0, 0.92], feet: { L: [0, 0.09], R: [0, 0.09] } },
    { t: 0.6, hip: [0, 0.9], lean: [-4, 0], hands: [-0.02, 1.84] },
    { t: 0.72, hands: [-0.02, 1.84] },
    { t: 0.88, hip: [0, 0.92], lean: [0, 0], hands: [-0.18, 1.32] },
  ],
}
