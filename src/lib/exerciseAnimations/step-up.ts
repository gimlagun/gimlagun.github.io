import type { ExerciseAnimation } from '../exerciseAnimation'

// The box top is at 0.4, so an ankle standing on it sits at 0.49.
export const stepUp: ExerciseAnimation = {
  catalogId: 'step-up',
  frames: 120,
  props: [{ kind: 'box', at: [-0.55, 0], height: 0.4 }],
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], armAngle: 0, elbowAngle: -8 },
    // Lift the left foot over the edge and plant it on the box.
    { t: 0.12, hip: [0, 0.9], lean: [8, 2], feet: { L: [-0.2, 0.66], R: [0, 0.09] } },
    { t: 0.23, hip: [-0.08, 0.89], lean: [22, 4], feet: { L: [-0.42, 0.49], R: [0, 0.09] } },
    // Drive through that heel and bring the right foot up beside it.
    { t: 0.41, hip: [-0.37, 1.29], lean: [10, 2], feet: { L: [-0.42, 0.49], R: [-0.2, 0.62] } },
    { t: 0.51, hip: [-0.45, 1.32], lean: [0, 0], feet: { L: [-0.42, 0.49], R: [-0.48, 0.49] } },
    { t: 0.6 },
    // Step down the same way: right foot first, then the left.
    { t: 0.7, hip: [-0.36, 1.24], lean: [12, 2], feet: { L: [-0.42, 0.49], R: [-0.2, 0.62] } },
    { t: 0.81, hip: [-0.16, 0.92], lean: [18, 4], feet: { L: [-0.42, 0.49], R: [0, 0.09] } },
    { t: 0.89, hip: [-0.03, 0.89], lean: [8, 2], feet: { L: [-0.22, 0.66], R: [0, 0.09] } },
    { t: 0.97, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09] },
  ],
}
