import type { ExerciseAnimation } from '../exerciseAnimation'

export const renegadeRow: ExerciseAnimation = {
  catalogId: 'renegade-row',
  frames: 108,
  load: 'dumbbell-end',
  keys: [
    {
      // High plank on two dumbbells, feet wide; the hips stay level.
      t: 0.0,
      hip: [-0.184, 0.452],
      lean: [71.5, 0],
      hands: [-0.62, 0.06],
      feet: { L: [0.6, 0.19], R: [0.6, 0.19] },
      foot: 70,
      wrist: 0,
    },
    // The left dumbbell rows up to the ribs.
    { t: 0.14, hands: { L: [-0.42, 0.42], R: [-0.62, 0.06] } },
    { t: 0.22 },
    { t: 0.4, hands: [-0.62, 0.06] },
    // Then the right one.
    { t: 0.6, hands: { L: [-0.62, 0.06], R: [-0.42, 0.42] } },
    { t: 0.68 },
    { t: 0.86, hands: [-0.62, 0.06] },
  ],
}
