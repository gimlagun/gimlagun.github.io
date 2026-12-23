import type { ExerciseAnimation } from '../exerciseAnimation'

export const wallSlide: ExerciseAnimation = {
  catalogId: 'wall-slide',
  frames: 96,
  props: [{ kind: 'wall', at: [0.38, 0] }],
  keys: [
    { t: 0.0, hip: [0.18, 0.9], lean: [-3, 0], feet: [0.05, 0.09], hands: [0.05, 1.3] },
    { t: 0.3, hands: [0.3, 1.5] },
    { t: 0.5, hands: [0.08, 1.82] },
    { t: 0.65, hands: [0.08, 1.82] },
  ],
}
