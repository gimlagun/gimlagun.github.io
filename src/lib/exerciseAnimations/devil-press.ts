import type { ExerciseAnimation } from '../exerciseAnimation'

export const devilPress: ExerciseAnimation = {
  catalogId: 'devil-press',
  frames: 150,
  load: 'dumbbell',
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0.05, 0.86] },
    // Fold and plant the dumbbells.
    { t: 0.1, hip: [0.06, 0.45], lean: [72, 8], hands: [-0.45, 0.12] },
    // Jump back, chest to the floor.
    // Airborne: hips up while the feet travel.
    { t: 0.16, hip: [0, 0.55], lean: [84, 0], feet: [0.4, 0.26], foot: 55 },
    {
      t: 0.22,
      hip: [-0.019, 0.479],
      lean: [69.5, 0],
      feet: [0.755, 0.19],
      foot: 70,
      hands: [-0.45, 0.12],
    },
    { t: 0.3, hip: [-0.06, 0.325], lean: [80.6, 0] },
    { t: 0.38, hip: [-0.019, 0.479], lean: [69.5, 0] },
    { t: 0.44, hip: [0, 0.55], lean: [84, 0], feet: [0.45, 0.26], foot: 55 },
    // Jump the feet in and stand with the bells swinging up.
    { t: 0.5, hip: [0.06, 0.45], lean: [72, 8], feet: [0.12, 0.09], foot: 0 },
    { t: 0.62, hip: [0.06, 0.7], lean: [20, 5], hands: [0.1, 0.6] },
    { t: 0.78, hip: [0, 0.92], lean: [-4, 0], hands: [-0.02, 1.86] },
    { t: 0.9, hip: [0, 0.92], lean: [-4, 0], hands: [-0.02, 1.86] },
  ],
}
