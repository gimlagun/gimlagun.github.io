import type { ExerciseAnimation } from '../exerciseAnimation'

export const wallSit: ExerciseAnimation = {
  catalogId: 'wall-sit',
  frames: 144,
  props: [{ kind: 'wall', at: [0.2, 0] }],
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [-4, 0], feet: [0, 0.09], hands: [0.02, 0.86] },
    { t: 0.4, hip: [0, 0.55], lean: [-10, 0], feet: [-0.4, 0.09], hands: [0.04, 0.62] },
    { t: 0.55, hip: [0, 0.55], lean: [-10, 0], feet: [-0.4, 0.09], hands: [0.04, 0.62] },
  ],
}
