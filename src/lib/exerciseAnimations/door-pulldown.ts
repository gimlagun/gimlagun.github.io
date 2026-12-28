import type { ExerciseAnimation } from '../exerciseAnimation'

export const doorPulldown: ExerciseAnimation = {
  catalogId: 'door-pulldown',
  frames: 60,
  props: [{ kind: 'bandAnchor', at: [-0.62, 2.02], to: 'hands' }],
  keys: [
    // Sitting on the floor, knees bent, long arms up along the sheets.
    { t: 0.0, hip: [0.16, 0.115], lean: [-14, 0], feet: [-0.3, 0.09], hands: [0.04, 1.08] },
    // The elbows come down and lift the body until the hands are at the shoulders.
    { t: 0.45, hip: [0.04, 0.6], hands: [-0.04, 1.06] },
    { t: 0.55, hip: [0.04, 0.6], hands: [-0.04, 1.06] },
  ],
}
