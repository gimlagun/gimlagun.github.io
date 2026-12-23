import type { ExerciseAnimation } from '../exerciseAnimation'

export const straightArmPulldown: ExerciseAnimation = {
  catalogId: 'straight-arm-pulldown',
  frames: 48,
  props: [{ kind: 'cable', at: [-0.55, 2.0] }, { kind: 'barEnd' }],
  keys: [
    // Slight hinge, arms reaching up and forward to the bar with soft elbows.
    // The arms are driven by angle so they swing from the shoulder on an arc.
    { t: 0.0, hip: [0.08, 0.9], lean: [14, 4], feet: [0, 0.09], armAngle: -110, elbowAngle: -8 },
    // Sweep down until the bar reaches the thighs.
    { t: 0.45, armAngle: 0 },
    { t: 0.55, armAngle: 0 },
  ],
}
