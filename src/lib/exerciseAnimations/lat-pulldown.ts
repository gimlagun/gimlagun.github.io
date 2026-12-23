import type { ExerciseAnimation } from '../exerciseAnimation'

export const latPulldown: ExerciseAnimation = {
  catalogId: 'lat-pulldown',
  frames: 60,
  props: [{ kind: 'barEnd' }],
  keys: [
    { t: 0.0, hip: [0.22, 0.52], lean: [-6, 0], feet: [0.5, 0.09], hands: [-0.1, 1.3] },
    { t: 0.45, hands: [-0.26, 0.98] },
    { t: 0.55, hands: [-0.26, 0.98] },
  ],
}
