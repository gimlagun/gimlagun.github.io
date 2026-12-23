import type { ExerciseAnimation } from '../exerciseAnimation'

export const reverseFly: ExerciseAnimation = {
  catalogId: 'reverse-fly',
  frames: 48,
  view: 'front',
  load: 'dumbbell-end',
  keys: [
    { t: 0.0, hip: [0.05, 0.88], lean: [15, 5], feet: [0, 0.09], hands: [-0.3, 1.05] },
    { t: 0.45, hands: [0.1, 1.05], armAbduct: 60 },
    { t: 0.55, hands: [0.1, 1.05], armAbduct: 60 },
  ],
}
