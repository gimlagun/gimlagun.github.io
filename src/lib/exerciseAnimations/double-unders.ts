import type { ExerciseAnimation } from '../exerciseAnimation'

export const doubleUnders: ExerciseAnimation = {
  catalogId: 'double-unders',
  frames: 48,
  props: [{ kind: 'rope' }],
  keys: [
    // Touchdown: the knees take the landing while the rope comes round.
    { t: 0.0, hip: [0, 0.88], lean: [4, 0], feet: [0, 0.09], hands: [-0.16, 0.96] },
    // The legs straighten, then the feet leave the floor.
    { t: 0.12, hip: [0, 0.92], feet: [0, 0.09], hands: [-0.15, 1.0] },
    { t: 0.25, hip: [0, 0.97], feet: [0, 0.15], hands: [-0.14, 1.06], foot: 15 },
    // Apex: the body floats and the toes point.
    { t: 0.5, hip: [0, 1.12], lean: [2, 0], feet: [0, 0.3], hands: [-0.12, 1.1], foot: 35 },
    { t: 0.68, hip: [0, 0.98], feet: [0, 0.16], hands: [-0.13, 1.06], foot: 15 },
    // Touchdown, then the next landing.
    { t: 0.82, hip: [0, 0.91], feet: [0, 0.09], hands: [-0.15, 0.99], foot: 0 },
    { t: 0.92, hip: [0, 0.88], hands: [-0.16, 0.96] },
  ],
}
