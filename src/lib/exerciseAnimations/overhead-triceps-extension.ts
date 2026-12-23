import type { ExerciseAnimation } from '../exerciseAnimation'

export const overheadTricepsExtension: ExerciseAnimation = {
  catalogId: 'overhead-triceps-extension',
  frames: 48,
  load: 'dumbbell',
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0.08, 1.52] },
    { t: 0.45, hands: [0, 1.88] },
    { t: 0.55, hands: [0, 1.88] },
  ],
}
