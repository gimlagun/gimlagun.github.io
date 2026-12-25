import type { ExerciseAnimation } from '../exerciseAnimation'

export const hangingWindshieldWiper: ExerciseAnimation = {
  catalogId: 'hanging-windshield-wiper',
  frames: 120,
  view: 'front',
  props: [{ kind: 'pullupBar' }],
  keys: [
    // Hanging with the straight legs raised in front of the body, then swung side to side.
    {
      t: 0.0,
      hip: [0, 1.05],
      hands: { L: [-0.25, 2.05], R: [0.25, 2.05] },
      legAbduct: { L: 180, R: 180 },
    },
    { t: 0.25, legAbduct: { L: 135, R: 225 }, leanSide: -5 },
    { t: 0.5, legAbduct: { L: 180, R: 180 }, leanSide: 0 },
    { t: 0.75, legAbduct: { L: 225, R: 135 }, leanSide: 5 },
  ],
}
