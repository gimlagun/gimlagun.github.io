import type { ExerciseAnimation } from '../exerciseAnimation'

export const facePull: ExerciseAnimation = {
  catalogId: 'face-pull',
  frames: 48,
  props: [{ kind: 'cable', at: [-0.75, 1.5] }],
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.48, 1.5] },
    { t: 0.45, hands: [-0.08, 1.52] },
    { t: 0.55, hands: [-0.08, 1.52] },
  ],
}
