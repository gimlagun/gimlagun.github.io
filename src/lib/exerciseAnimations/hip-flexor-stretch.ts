import type { ExerciseAnimation } from '../exerciseAnimation'

export const hipFlexorStretch: ExerciseAnimation = {
  catalogId: 'hip-flexor-stretch',
  frames: 120,
  keys: [
    {
      // Half-kneeling: back thigh vertical, front foot flat, hands on the front thigh.
      t: 0.0,
      hip: [0.2, 0.47],
      lean: [0, 0],
      feet: { L: [-0.3, 0.09], R: [0.63, 0.06] },
      // The back foot rests on its laces.
      foot: { L: 0, R: 180 },
      hands: [-0.07, 0.57],
      wrist: 0,
    },
    // Push the hips forward over the planted knee, keeping the torso upright.
    { t: 0.35, hip: [0.03, 0.435], hands: [-0.23, 0.565] },
    { t: 0.7, hip: [0.03, 0.435], hands: [-0.23, 0.565] },
  ],
}
