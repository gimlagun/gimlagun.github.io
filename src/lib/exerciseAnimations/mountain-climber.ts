import type { ExerciseAnimation } from '../exerciseAnimation'

export const mountainClimber: ExerciseAnimation = {
  catalogId: 'mountain-climber',
  frames: 28,
  keys: [
    // High plank, left knee driven under the chest.
    {
      t: 0.0,
      hip: [-0.17, 0.465],
      lean: [74, 0],
      hands: [-0.62, 0.06],
      feet: { L: [-0.05, 0.17], R: [0.6, 0.19] },
      foot: 60,
      wrist: 0,
    },
    // The feet switch in the air while the hips stay level.
    { t: 0.25, feet: { L: [0.28, 0.26], R: [0.28, 0.2] } },
    { t: 0.5, feet: { L: [0.6, 0.19], R: [-0.05, 0.17] } },
    { t: 0.75, feet: { L: [0.28, 0.2], R: [0.28, 0.26] } },
  ],
}
