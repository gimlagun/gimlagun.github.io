import type { ExerciseAnimation } from '../exerciseAnimation'

// Seen from above, head to the left: the arms stay out in a T while both bent
// knees rest on one side, breathing, then roll up over the hips and down to the
// other side.
export const supineTwist: ExerciseAnimation = {
  catalogId: 'supine-twist',
  frames: 192,
  view: 'top',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.8],
      lean: [90, 0],
      armAngle: { L: 180, R: 0 },
      elbowAngle: 0,
      thighAngle: 0,
      kneeAngle: 90,
      foot: 180,
      legRoll: 0,
    },
    // The knees lift a little on the inhale and sink again on the exhale.
    { t: 0.15, legRoll: 18 },
    { t: 0.3, legRoll: 0 },
    { t: 0.5, legRoll: 180 },
    { t: 0.65, legRoll: 162 },
    { t: 0.8, legRoll: 180 },
  ],
}
