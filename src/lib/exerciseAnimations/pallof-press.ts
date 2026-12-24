import type { ExerciseAnimation } from '../exerciseAnimation'

export const pallofPress: ExerciseAnimation = {
  catalogId: 'pallof-press',
  frames: 72,
  // The anchor is really off to the side; it is drawn behind so the band can be seen.
  props: [{ kind: 'bandAnchor', at: [0.5, 1.22], to: 'hands' }],
  keys: [
    {
      // Hands held at the chest, elbows down.
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: { L: [-0.1, 0.09], R: [0.1, 0.09] },
      hands: { L: [-0.2, 1.2], R: [-0.2, 1.17] },
    },
    // Press straight out in front of the chest and hold.
    { t: 0.4, hands: { L: [-0.6, 1.3], R: [-0.6, 1.27] }, lean: [2, 0] },
    { t: 0.55, hands: { L: [-0.6, 1.3], R: [-0.6, 1.27] }, lean: [2, 0] },
  ],
}
