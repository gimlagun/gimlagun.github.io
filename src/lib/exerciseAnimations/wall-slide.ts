import type { ExerciseAnimation } from '../exerciseAnimation'

export const wallSlide: ExerciseAnimation = {
  catalogId: 'wall-slide',
  frames: 96,
  props: [{ kind: 'wall', at: [0.32, 0] }],
  // Back and hands stay on the wall while the elbows extend overhead.
  keys: [
    {
      t: 0.0,
      hip: [0.12, 0.9],
      lean: -3,
      feet: [0.02, 0.09],
      hands: [0.27, 1.38],
      armBend: -1,
      wrist: -90,
    },
    { t: 0.35, hands: [0.26, 1.87] },
    { t: 0.55, hands: [0.26, 1.87] },
    { t: 0.9, hands: [0.27, 1.38] },
  ],
}
