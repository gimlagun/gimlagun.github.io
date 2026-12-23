import type { ExerciseAnimation } from '../exerciseAnimation'

export const curtsyLunge: ExerciseAnimation = {
  catalogId: 'curtsy-lunge',
  frames: 72,
  view: 'front',
  load: 'dumbbell',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      armAbduct: 8,
      armAngle: 0,
      elbowAngle: 0,
    },
    // The right leg steps back and across behind the left one. Its foot target
    // sits below the floor because the abduction shortens the drawn leg.
    {
      t: 0.4,
      hip: [0, 0.56],
      lean: [10, 4],
      feet: { L: [-0.22, 0.09], R: [0.35, -0.1] },
      legAbduct: { L: 0, R: -46 },
    },
    {
      t: 0.55,
      hip: [0, 0.56],
      lean: [10, 4],
      feet: { L: [-0.22, 0.09], R: [0.35, -0.1] },
      legAbduct: { L: 0, R: -46 },
    },
  ],
}
