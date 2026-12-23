import type { ExerciseAnimation } from '../exerciseAnimation'

export const frontRaise: ExerciseAnimation = {
  catalogId: 'front-raise',
  frames: 48,
  load: 'dumbbell-end',
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0, 0.84] },
    { t: 0.45, hands: [-0.53, 1.38] },
    { t: 0.55, hands: [-0.53, 1.38] },
  ],
}
