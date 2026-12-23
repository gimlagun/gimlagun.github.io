import type { ExerciseAnimation } from '../exerciseAnimation'

export const lateralRaise: ExerciseAnimation = {
  catalogId: 'lateral-raise',
  frames: 48,
  view: 'front',
  load: 'dumbbell-end',
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0, 0.84] },
    { t: 0.45, hands: [-0.05, 1.2], armAbduct: 70 },
    { t: 0.55, hands: [-0.05, 1.2], armAbduct: 70 },
  ],
}
