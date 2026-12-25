import type { ExerciseAnimation } from '../exerciseAnimation'

export const halfKneelingDumbbellPress: ExerciseAnimation = {
  catalogId: 'half-kneeling-dumbbell-press',
  frames: 216,
  load: 'dumbbell-end',
  keys: [
    // Half-kneeling: back thigh vertical, front foot flat, back toes tucked, dumbbells at the shoulders.
    {
      t: 0.0,
      hip: [0.2, 0.47],
      lean: [0, 0],
      feet: { L: [-0.3, 0.09], R: [0.61, 0.19] },
      foot: { L: 0, R: 70 },
      hands: [0.04, 0.91],
    },
    // Press straight overhead with the ribs down.
    { t: 0.45, lean: [-3, 0], hands: [0.17, 1.41] },
    { t: 0.55, lean: [-3, 0], hands: [0.17, 1.41] },
  ],
}
