import type { ExerciseAnimation } from '../exerciseAnimation'

export const tuckHold: ExerciseAnimation = {
  catalogId: 'tuck-hold',
  frames: 144,
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.12, 0.9] },
    // Fold into the tuck: thighs near level, chest low, hands in front of the face.
    { t: 0.25, hip: [0.25, 0.55], lean: [54, 10], hands: [-0.5, 0.8] },
    // Hold, with only the small sway of keeping the balance.
    { t: 0.5, hip: [0.245, 0.565] },
    { t: 0.75, hip: [0.25, 0.55] },
  ],
}
