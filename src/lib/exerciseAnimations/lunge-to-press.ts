import type { ExerciseAnimation } from '../exerciseAnimation'

export const lungeToPress: ExerciseAnimation = {
  catalogId: 'lunge-to-press',
  frames: 168,
  load: 'dumbbell',
  keys: [
    // Dumbbells at the shoulders, then the right foot steps back.
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: { L: [0, 0.09], R: [0, 0.09] },
      foot: { L: 0, R: 0 },
      hands: [-0.16, 1.4],
    },
    {
      t: 0.07,
      hip: [0.08, 0.82],
      lean: [4, 1],
      feet: { L: [0, 0.09], R: [0.34, 0.22] },
      foot: { L: 0, R: 40 },
      hands: [-0.11, 1.3],
    },
    {
      t: 0.14,
      hip: [0.2, 0.54],
      lean: [8, 2],
      feet: { L: [0, 0.09], R: [0.62, 0.19] },
      foot: { L: 0, R: 70 },
      hands: [-0.03, 1.02],
    },
    { t: 0.19 },
    // Drive up through the front heel.
    {
      t: 0.26,
      hip: [0.08, 0.8],
      lean: [4, 1],
      feet: { L: [0, 0.09], R: [0.34, 0.22] },
      foot: { L: 0, R: 40 },
      hands: [-0.11, 1.28],
    },
    {
      t: 0.32,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: { L: [0, 0.09], R: [0, 0.09] },
      foot: { L: 0, R: 0 },
      hands: [-0.16, 1.4],
    },
    // Press to straight arms once both feet are down.
    { t: 0.41, hands: [0, 1.915] },
    { t: 0.45, hands: [0, 1.915] },
    // Dumbbells at the shoulders, then the left foot steps back.
    {
      t: 0.5,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: { L: [0, 0.09], R: [0, 0.09] },
      foot: { L: 0, R: 0 },
      hands: [-0.16, 1.4],
    },
    {
      t: 0.57,
      hip: [0.08, 0.82],
      lean: [4, 1],
      feet: { L: [0.34, 0.22], R: [0, 0.09] },
      foot: { L: 40, R: 0 },
      hands: [-0.11, 1.3],
    },
    {
      t: 0.64,
      hip: [0.2, 0.54],
      lean: [8, 2],
      feet: { L: [0.62, 0.19], R: [0, 0.09] },
      foot: { L: 70, R: 0 },
      hands: [-0.03, 1.02],
    },
    { t: 0.69 },
    // Drive up through the front heel.
    {
      t: 0.76,
      hip: [0.08, 0.8],
      lean: [4, 1],
      feet: { L: [0.34, 0.22], R: [0, 0.09] },
      foot: { L: 40, R: 0 },
      hands: [-0.11, 1.28],
    },
    {
      t: 0.82,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: { L: [0, 0.09], R: [0, 0.09] },
      foot: { L: 0, R: 0 },
      hands: [-0.16, 1.4],
    },
    // Press to straight arms once both feet are down.
    { t: 0.91, hands: [0, 1.915] },
    { t: 0.95, hands: [0, 1.915] },
  ],
}
