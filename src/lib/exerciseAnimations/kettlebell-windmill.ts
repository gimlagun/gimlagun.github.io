import type { ExerciseAnimation } from '../exerciseAnimation'

export const kettlebellWindmill: ExerciseAnimation = {
  catalogId: 'kettlebell-windmill',
  frames: 120,
  view: 'front',
  load: 'kettlebell',
  loadSide: 'L',
  // The top hand aims past the arm's reach so the elbow stays locked.
  keys: [
    // Wide stance, bell locked out overhead.
    {
      t: 0.0,
      hip: [0, 0.9],
      hipSide: 0,
      leanSide: 0,
      frontFeet: { L: [0.27, 0.09], R: [-0.27, 0.09] },
      frontHands: { L: [0.2, 2.1], R: [-0.27, 0.82] },
    },
    // The hips push out under the bell while the free hand slides down the leg.
    {
      t: 0.42,
      hip: [0, 0.88],
      hipSide: 0.13,
      leanSide: 68,
      frontHands: { L: [-0.22, 1.95], R: [-0.32, 0.32] },
    },
    { t: 0.55 },
  ],
}
