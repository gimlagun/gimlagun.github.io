import type { ExerciseAnimation } from '../exerciseAnimation'

// Seen from above, lying face down with the head to the left: the straight
// arms sweep together from overhead out to a T and down to the hips. The two
// angles always add up to 180 so the arms mirror each other.
export const reverseSnowAngel: ExerciseAnimation = {
  catalogId: 'reverse-snow-angel',
  frames: 96,
  view: 'top',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.8],
      lean: [90, 0],
      armAngle: { L: 255, R: -75 },
      elbowAngle: 0,
      thighAngle: 90,
      foot: 180,
    },
    { t: 0.2, armAngle: { L: 180, R: 0 } },
    { t: 0.4, armAngle: { L: 100, R: 80 } },
    { t: 0.55 },
    { t: 0.75, armAngle: { L: 180, R: 0 } },
  ],
}
