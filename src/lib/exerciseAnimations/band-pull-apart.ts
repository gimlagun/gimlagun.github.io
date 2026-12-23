import type { ExerciseAnimation } from '../exerciseAnimation'

export const bandPullApart: ExerciseAnimation = {
  catalogId: 'band-pull-apart',
  frames: 48,
  view: 'front',
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0.02, 0.86] },
    { t: 0.45, hands: [-0.02, 0.9], armAbduct: { L: 85, R: 85 } },
    { t: 0.55, hands: [-0.02, 0.9], armAbduct: { L: 85, R: 85 } },
  ],
}
