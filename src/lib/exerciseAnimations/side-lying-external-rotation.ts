import type { ExerciseAnimation } from '../exerciseAnimation'

// Seen from above, lying on one side: the top forearm turns about the elbow at the ribs.
export const sideLyingExternalRotation: ExerciseAnimation = {
  catalogId: 'side-lying-external-rotation',
  frames: 84,
  view: 'top',
  load: 'dumbbell',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.8],
      lean: [90, 0],
      // One arm under the head, the other hand in front of the belly.
      hands: { L: [-0.2, 0.55], R: [-0.88, 0.72] },
      feet: [0.56, 0.8],
      legRoll: 0,
      foot: 90,
    },
    { t: 0.4, hands: { L: [-0.2, 0.62], R: [-0.88, 0.72] } },
    { t: 0.5, hands: { L: [-0.2, 0.62], R: [-0.88, 0.72] } },
  ],
}
