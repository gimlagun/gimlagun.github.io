import type { ExerciseAnimation } from '../exerciseAnimation'

// Seen from the front: sit deep over one leg while the other stays fully
// straight out to the side, then shift across. The feet never move; the hips
// are high enough at the start for both legs to be straight.
export const cossackSquat: ExerciseAnimation = {
  catalogId: 'cossack-squat',
  frames: 96,
  view: 'front',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.8],
      hipSide: 0,
      frontFeet: { L: [0.54, 0.09], R: [-0.54, 0.09] },
      frontHands: { L: [0.08, 1.15], R: [-0.08, 1.15] },
    },
    // Over the left leg, the right leg straight.
    {
      t: 0.2,
      hip: [0, 0.48],
      hipSide: 0.3,
      frontHands: { L: [0.38, 0.85], R: [0.22, 0.85] },
    },
    { t: 0.3 },
    { t: 0.5, hip: [0, 0.8], hipSide: 0, frontHands: { L: [0.08, 1.15], R: [-0.08, 1.15] } },
    // Over the right leg.
    {
      t: 0.7,
      hip: [0, 0.48],
      hipSide: -0.3,
      frontHands: { L: [-0.22, 0.85], R: [-0.38, 0.85] },
    },
    { t: 0.8 },
  ],
}
