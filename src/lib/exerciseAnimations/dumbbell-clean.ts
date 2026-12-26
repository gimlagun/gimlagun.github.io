import type { ExerciseAnimation } from '../exerciseAnimation'

export const dumbbellClean: ExerciseAnimation = {
  catalogId: 'dumbbell-clean',
  frames: 132,
  load: 'dumbbell',
  keys: [
    // Hinged over the dumbbells, arms straight.
    { t: 0.0, hip: [0.14, 0.52], lean: [45, 8], feet: [0, 0.09], hands: [-0.21, 0.29] },
    // Push the floor away: past the knees with the arms still straight.
    { t: 0.13, hip: [0.12, 0.72], hands: [-0.23, 0.47] },
    // Snap the hips and rise onto the toes.
    {
      t: 0.24,
      hip: [-0.04, 0.98],
      lean: [-6, -2],
      feet: [-0.01, 0.15],
      foot: 45,
      hands: [-0.14, 0.93],
    },
    // Elbows high, dumbbells close to the body.
    { t: 0.31, hip: [-0.02, 0.96], lean: [-3, 0], hands: [-0.17, 1.22] },
    // Drop under them and catch on the shoulders.
    {
      t: 0.41,
      hip: [0.08, 0.74],
      lean: [10, 2],
      feet: [0, 0.09],
      foot: 0,
      hands: [-0.16, 1.22],
    },
    { t: 0.55, hip: [0, 0.92], lean: [0, 0], hands: [-0.16, 1.4] },
    { t: 0.68 },
    // Lower with control: to the hips, past the knees, to the floor.
    { t: 0.8, hip: [0.02, 0.9], lean: [6, 0], hands: [-0.16, 0.9] },
    { t: 0.9, hip: [0.12, 0.72], lean: [45, 8], hands: [-0.23, 0.47] },
  ],
}
