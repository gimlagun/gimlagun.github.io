import type { ExerciseAnimation } from '../exerciseAnimation'

// Seen from above, lying on one side: the feet stay together while the top
// knee opens toward the viewer.
export const clamshell: ExerciseAnimation = {
  catalogId: 'clamshell',
  frames: 72,
  view: 'top',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.8],
      lean: [90, 0],
      // One arm under the head, the other hand on the floor in front.
      hands: { L: [-0.32, 0.45], R: [-0.88, 0.72] },
      feet: [0.56, 0.8],
      legRoll: 0,
      foot: 90,
    },
    { t: 0.4, legRoll: { L: 75, R: 0 } },
    { t: 0.55 },
  ],
}
