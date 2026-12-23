import type { ExerciseAnimation } from '../exerciseAnimation'

export const boxJump: ExerciseAnimation = {
  catalogId: 'box-jump',
  frames: 72,
  props: [{ kind: 'box', at: [-0.5, 0], height: 0.45 }],
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0, 0.84] },
    { t: 0.12, hip: [0.06, 0.6], lean: [22, 8], hands: [0.05, 0.55] },
    { t: 0.25, hip: [-0.08, 1.0], lean: [8, 4], feet: [-0.08, 0.3], hands: [-0.1, 1.1] },
    { t: 0.38, hip: [-0.3, 1.32], lean: [4, 0], feet: [-0.32, 0.66], hands: [-0.1, 1.35] },
    { t: 0.48, hip: [-0.45, 1.2], lean: [16, 6], feet: [-0.45, 0.45], hands: [-0.3, 1.2] },
    { t: 0.58, hip: [-0.45, 1.28], lean: [0, 0], hands: [-0.2, 1.3] },
    { t: 0.7, hip: [-0.38, 1.0], lean: [18, 6], hands: [-0.18, 1.1] },
    { t: 0.8, hip: [-0.1, 1.1], lean: [6, 2], feet: [-0.05, 0.42], hands: [-0.1, 1.03] },
    { t: 0.9, hip: [0.06, 0.6], lean: [20, 6], feet: [0, 0.09], hands: [0.05, 0.55] },
  ],
}
