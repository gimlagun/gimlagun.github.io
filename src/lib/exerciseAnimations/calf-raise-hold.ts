import type { ExerciseAnimation } from '../exerciseAnimation'

export const calfRaiseHold: ExerciseAnimation = {
  catalogId: 'calf-raise-hold',
  frames: 144,
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0.02, 0.86] },
    // Up on the balls of the feet, and a long stop there.
    { t: 0.24, hip: [-0.04, 1.03], feet: [-0.04, 0.2], foot: 45, hands: [-0.02, 0.97] },
    { t: 0.78, hip: [-0.04, 1.03], feet: [-0.04, 0.2], foot: 45, hands: [-0.02, 0.97] },
  ],
}
