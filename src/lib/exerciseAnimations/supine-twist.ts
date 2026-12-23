import type { ExerciseAnimation } from '../exerciseAnimation'

// Seen from above, head to the left: the arms stay out in a T and both bent
// knees roll from one side, over the hips, to the other. The leg angles keep
// growing through the middle pose so the shins fold back instead of
// straightening on the way across.
export const supineTwist: ExerciseAnimation = {
  catalogId: 'supine-twist',
  frames: 144,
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
    },
    { t: 0.2 },
    { t: 0.35, thighAngle: 90, kneeAngle: 180 },
    { t: 0.5, thighAngle: 180, kneeAngle: 270 },
    { t: 0.7 },
    { t: 0.85, thighAngle: 90, kneeAngle: 180 },
  ],
}
