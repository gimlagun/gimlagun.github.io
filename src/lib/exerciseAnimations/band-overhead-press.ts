import type { ExerciseAnimation } from '../exerciseAnimation'

export const bandOverheadPress: ExerciseAnimation = {
  catalogId: 'band-overhead-press',
  frames: 60,
  band: true,
  keys: [
    // Standing on the band, hands at the shoulders.
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.16, 1.36] },
    { t: 0.45, hip: [0, 0.9], lean: [-6, 0], hands: [-0.02, 1.86] },
    { t: 0.55, hip: [0, 0.9], lean: [-6, 0], hands: [-0.02, 1.86] },
  ],
}
