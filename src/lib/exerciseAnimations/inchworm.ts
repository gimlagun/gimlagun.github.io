import type { ExerciseAnimation } from '../exerciseAnimation'

export const inchworm: ExerciseAnimation = {
  catalogId: 'inchworm',
  frames: 96,
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0.02, 0.86] },
    { t: 0.12, hip: [0.1, 0.85], lean: [85, 45], hands: [-0.35, 0.2] },
    { t: 0.28, hip: [-0.05, 0.5], lean: [75, 10], hands: [-0.65, 0.06], foot: 0 },
    { t: 0.4, hip: [-0.26, 0.24], lean: [80, 0], hands: [-0.97, 0.06] },
    { t: 0.5, hip: [-0.26, 0.24], lean: [80, 0], hands: [-0.97, 0.06] },
    { t: 0.62, hip: [-0.05, 0.5], lean: [75, 10], hands: [-0.65, 0.06] },
    { t: 0.8, hip: [0.1, 0.85], lean: [85, 45], hands: [-0.35, 0.2] },
  ],
}
