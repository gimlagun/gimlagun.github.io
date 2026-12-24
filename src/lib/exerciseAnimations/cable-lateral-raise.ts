import type { ExerciseAnimation } from '../exerciseAnimation'

export const cableLateralRaise: ExerciseAnimation = {
  catalogId: 'cable-lateral-raise',
  frames: 48,
  view: 'front',
  // One arm at a time, the low pulley on the other side of the body.
  loadSide: 'L',
  props: [{ kind: 'cable', at: [-0.6, 0.12] }],
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      hands: { L: [0, 0.84], R: [0, 0.84] },
    },
    { t: 0.45, hands: { L: [-0.05, 1.2], R: [0, 0.84] }, armAbduct: { L: 70, R: 0 } },
    { t: 0.55, hands: { L: [-0.05, 1.2], R: [0, 0.84] }, armAbduct: { L: 70, R: 0 } },
  ],
}
