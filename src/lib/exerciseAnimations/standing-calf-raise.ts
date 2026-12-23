import type { ExerciseAnimation } from '../exerciseAnimation'

export const standingCalfRaise: ExerciseAnimation = {
  catalogId: 'standing-calf-raise',
  frames: 60,
  keys: [
    // Flat on the floor, standing tall.
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], foot: 0 },
    // Rise as high as possible onto the balls of the feet.
    { t: 0.4, hip: [0, 1.04], feet: [0, 0.21], foot: -55 },
    { t: 0.55, hip: [0, 1.04], feet: [0, 0.21], foot: -55 },
  ],
}
