import type { ExerciseAnimation } from '../exerciseAnimation'

export const bandLatPulldown: ExerciseAnimation = {
  catalogId: 'band-lat-pulldown',
  frames: 60,
  props: [{ kind: 'bandAnchor', at: [-0.4, 1.85], to: 'hands' }],
  keys: [
    // Tall kneeling, shins on the floor behind, arms reaching up to the band.
    {
      t: 0.0,
      hip: [0, 0.5],
      lean: [-4, 0],
      thighAngle: 0,
      kneeAngle: 88,
      foot: 180,
      hands: [-0.12, 1.45],
    },
    // The elbows drive down and back, bringing the hands to the upper chest.
    { t: 0.45, lean: [-8, 0], hands: [-0.18, 0.93] },
    { t: 0.55, lean: [-8, 0], hands: [-0.18, 0.93] },
  ],
}
