import type { ExerciseAnimation } from '../exerciseAnimation'

export const cableCurl: ExerciseAnimation = {
  catalogId: 'cable-curl',
  frames: 48,
  props: [{ kind: 'cable', at: [-0.7, 0.12] }],
  keys: [
    // Standing facing a low pulley, arms hanging
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.1, 0.86] },
    // Curl up with the elbows pinned to the sides
    { t: 0.45, hands: [-0.28, 1.22], lean: [-3, 0] },
    { t: 0.55, hands: [-0.28, 1.22], lean: [-3, 0] },
  ],
}
