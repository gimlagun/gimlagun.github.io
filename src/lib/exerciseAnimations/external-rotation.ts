import type { ExerciseAnimation } from '../exerciseAnimation'

export const externalRotation: ExerciseAnimation = {
  catalogId: 'external-rotation',
  frames: 84,
  view: 'front',
  // The left arm works against a band anchored on the other side.
  props: [{ kind: 'bandAnchor', at: [-0.65, 1.08], to: 'hands' }],
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      hands: { L: [0.04, 1.0], R: [0, 0.85] },
      armAbduct: { L: -30, R: 0 },
    },
    { t: 0.45, armAbduct: { L: 50, R: 0 } },
    { t: 0.55, armAbduct: { L: 50, R: 0 } },
  ],
}
