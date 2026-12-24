import type { ExerciseAnimation } from '../exerciseAnimation'

export const hipAbductionMachine: ExerciseAnimation = {
  catalogId: 'hip-abduction-machine',
  frames: 72,
  view: 'front',
  limbsInFront: true,
  hand: 'fist',
  props: [{ kind: 'hipMachine', seat: 0.65, pads: 'outside' }],
  keys: [
    // Knees together, pads on the outside of the thighs.
    {
      t: 0.0,
      hip: [0, 0.72],
      thighAngle: -60,
      kneeAngle: 60,
      legAbduct: 8,
      frontHands: { L: [0.3, 0.75], R: [-0.3, 0.75] },
    },
    // Push the knees apart, then return slowly.
    { t: 0.45, legAbduct: 42 },
    { t: 0.55, legAbduct: 42 },
  ],
}
