import type { ExerciseAnimation } from '../exerciseAnimation'

// Front view: sitting with the knees up, the chest turns and the hands travel
// together from beside one hip to beside the other.
export const russianTwist: ExerciseAnimation = {
  catalogId: 'russian-twist',
  frames: 96,
  view: 'front',
  limbsInFront: true,
  hand: 'fist',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.14],
      lean: [-22, -10],
      feet: [-0.55, 0.22],
      legBend: -1,
      legAbduct: 16,
      armAngle: -40,
      elbowAngle: 0,
      armAbduct: -29,
      twist: 0,
    },
    { t: 0.25, twist: 50, armAngle: { L: -55, R: -10 }, armAbduct: { L: 33, R: -54 } },
    { t: 0.5, twist: 0, armAngle: -40, armAbduct: -29 },
    { t: 0.75, twist: -50, armAngle: { L: -10, R: -55 }, armAbduct: { L: -54, R: 33 } },
  ],
}
