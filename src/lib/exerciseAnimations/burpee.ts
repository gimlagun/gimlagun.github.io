import type { ExerciseAnimation } from '../exerciseAnimation'

export const burpee: ExerciseAnimation = {
  catalogId: 'burpee',
  frames: 60,
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0.05, 0.84] },
    { t: 0.15, hip: [0.12, 0.52], lean: [25, 10], hands: [-0.35, 0.06] },
    { t: 0.3, hip: [-0.2, 0.35], lean: [75, 0], feet: [0.5, 0.06], foot: 0 },
    { t: 0.38, hip: [-0.24, 0.26], lean: [80, 0] },
    { t: 0.48, hip: [-0.2, 0.35], lean: [75, 0] },
    { t: 0.6, hip: [0.12, 0.52], lean: [25, 10], hands: [-0.35, 0.06], feet: [0.15, 0.09] },
    { t: 0.75, hip: [0, 0.98], lean: [0, 0], hands: [-0.05, 1.95], feet: [0, 0.18] },
    { t: 0.85, hip: [0, 0.92], lean: [0, 0], hands: [0.05, 0.84], feet: [0, 0.09] },
  ],
}
