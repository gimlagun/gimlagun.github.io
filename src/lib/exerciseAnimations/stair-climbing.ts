import type { ExerciseAnimation } from '../exerciseAnimation'

export const stairClimbing: ExerciseAnimation = {
  catalogId: 'stair-climbing',
  frames: 32,
  props: [{ kind: 'stairs', at: [0.15, 0] }],
  // The staircase scrolls one step per half loop. The standing foot rides its
  // step down while the other swings up to the next one.
  keys: [
    {
      t: 0.0,
      hip: [0, 1.01],
      lean: [8, 2],
      feet: { L: [-0.2, 0.37], R: [0.05, 0.23] },
      armAngle: { L: 25, R: -35 },
      elbowAngle: -75,
    },
    {
      t: 0.25,
      hip: [0, 0.99],
      feet: { L: [-0.075, 0.3], R: [-0.08, 0.56] },
      armAngle: { L: -5, R: -5 },
    },
    {
      t: 0.5,
      hip: [0, 1.01],
      feet: { L: [0.05, 0.23], R: [-0.2, 0.37] },
      armAngle: { L: -35, R: 25 },
    },
    {
      t: 0.75,
      hip: [0, 0.99],
      feet: { L: [-0.08, 0.56], R: [-0.075, 0.3] },
      armAngle: { L: -5, R: -5 },
    },
  ],
}
