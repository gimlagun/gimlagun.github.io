import type { ExerciseAnimation, ExerciseAnimationKey } from '../exerciseAnimation'

/** Both feet together, `side` meters off the line and `lift` off the floor. */
function feetTogether(side: number, lift: number): Pick<ExerciseAnimationKey, 'frontFeet'> {
  return { frontFeet: { L: [side + 0.08, 0.09 + lift], R: [side - 0.08, 0.09 + lift] } }
}

// Seen from the front: quick, low hops over a line with the feet together. The
// feet travel further than the hips, as in short ski turns. The knees only bow
// outward in this view, so the legs stay almost straight.
export const lineHop: ExerciseAnimation = {
  catalogId: 'line-hop',
  frames: 28,
  view: 'front',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.895],
      hipSide: 0.09,
      armAngle: 0,
      elbowAngle: 0,
      armAbduct: 32,
      ...feetTogether(0.2, 0),
    },
    { t: 0.12, hip: [0, 0.88] },
    { t: 0.3, hip: [0, 1.025], hipSide: 0, armAbduct: 42, ...feetTogether(0, 0.12) },
    { t: 0.5, hip: [0, 0.895], hipSide: -0.09, armAbduct: 32, ...feetTogether(-0.2, 0) },
    { t: 0.62, hip: [0, 0.88] },
    { t: 0.8, hip: [0, 1.025], hipSide: 0, armAbduct: 42, ...feetTogether(0, 0.12) },
  ],
}
