import type { ExerciseAnimation } from '../exerciseAnimation'

export const tandemStance: ExerciseAnimation = {
  catalogId: 'tandem-stance',
  frames: 144,
  keys: [
    // Feet side by side, hands on the hips.
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0.06, 0.99] },
    // One foot steps right in front of the other, heel to toe.
    { t: 0.1, hip: [-0.05, 0.9], feet: { L: [-0.14, 0.17], R: [0, 0.09] } },
    { t: 0.2, hip: [-0.12, 0.89], feet: { L: [-0.25, 0.09], R: [0, 0.09] }, hands: [-0.06, 0.96] },
    // Hold, with the small sway of balancing.
    { t: 0.4, hip: [-0.13, 0.89], lean: [1, 0], hands: [-0.07, 0.96] },
    { t: 0.6, hip: [-0.11, 0.89], lean: [-1, 0], hands: [-0.05, 0.96] },
    { t: 0.8, hip: [-0.12, 0.89], lean: [0, 0], hands: [-0.06, 0.96] },
    { t: 0.9, hip: [-0.05, 0.9], feet: { L: [-0.14, 0.17], R: [0, 0.09] }, hands: [0.01, 0.97] },
  ],
}
