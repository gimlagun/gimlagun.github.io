import type { ExerciseAnimation } from '../exerciseAnimation'

// Seen from the front: a wide stance, the dumbbell held in both hands between the legs.
export const dumbbellSumoSquat: ExerciseAnimation = {
  catalogId: 'dumbbell-sumo-squat',
  frames: 72,
  view: 'front',
  load: 'dumbbell-end',
  loadSide: 'L',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.85],
      frontFeet: { L: [0.3, 0.09], R: [-0.3, 0.09] },
      frontHands: { L: [0.04, 0.6], R: [-0.04, 0.6] },
    },
    {
      t: 0.45,
      hip: [0, 0.5],
      frontHands: { L: [0.04, 0.3], R: [-0.04, 0.3] },
    },
    { t: 0.55 },
  ],
}
