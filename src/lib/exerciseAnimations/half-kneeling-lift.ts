import type { ExerciseAnimation } from '../exerciseAnimation'

export const halfKneelingLift: ExerciseAnimation = {
  catalogId: 'half-kneeling-lift',
  frames: 84,
  // The low pulley is really off to the side; it is drawn behind so the cable can be seen.
  props: [{ kind: 'cable', at: [0.85, 0.14] }],
  keys: [
    // Half-kneeling, hands together by the back hip.
    {
      t: 0.0,
      hip: [0.2, 0.47],
      lean: [4, 0],
      twist: 30,
      feet: { L: [-0.3, 0.09], R: [0.61, 0.19] },
      foot: { L: 0, R: 70 },
      hands: [0.26, 0.55],
    },
    // Lift across the body to above the opposite shoulder, hips still.
    { t: 0.42, lean: [0, 0], twist: -30, hands: [-0.16, 1.24] },
    { t: 0.55 },
  ],
}
