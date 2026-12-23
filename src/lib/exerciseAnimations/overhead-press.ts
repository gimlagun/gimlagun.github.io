import type { ExerciseAnimation } from '../exerciseAnimation'

export const overheadPress: ExerciseAnimation = {
  catalogId: 'overhead-press',
  frames: 60,
  keys: [
    { t: 0.0, hip: [0, 0.92], feet: [0, 0.09], hands: [-0.18, 1.3], bar: [-0.18, 1.3] },
    { t: 0.5, hip: [0, 0.9], hands: [-0.02, 1.88], bar: [-0.02, 1.88], lean: [-6, 0] },
    { t: 0.6, hip: [0, 0.9], hands: [-0.02, 1.88], bar: [-0.02, 1.88], lean: [-6, 0] },
  ],
}
