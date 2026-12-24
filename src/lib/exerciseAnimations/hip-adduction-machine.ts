import type { ExerciseAnimation } from '../exerciseAnimation'

export const hipAdductionMachine: ExerciseAnimation = {
  catalogId: 'hip-adduction-machine',
  frames: 72,
  view: 'front',
  limbsInFront: true,
  hand: 'fist',
  props: [{ kind: 'hipMachine', seat: 0.65, pads: 'inside' }],
  keys: [
    // Knees apart, pads on the inside of the thighs.
    {
      t: 0.0,
      hip: [0, 0.72],
      thighAngle: -60,
      kneeAngle: 60,
      legAbduct: 42,
      frontHands: { L: [0.3, 0.75], R: [-0.3, 0.75] },
    },
    // Squeeze the knees together, then open slowly.
    { t: 0.45, legAbduct: 8 },
    { t: 0.55, legAbduct: 8 },
  ],
}
