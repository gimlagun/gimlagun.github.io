import type { ExerciseAnimation } from '../exerciseAnimation'

export const abWheelRollout: ExerciseAnimation = {
  catalogId: 'ab-wheel-rollout',
  frames: 60,
  props: [{ kind: 'wheel' }],
  keys: [
    // The arms are driven by angle so they stay straight through the whole rep.
    // Kneeling over the wheel.
    {
      t: 0.0,
      hip: [0.29, 0.47],
      lean: [72, 0],
      armAngle: -14.8,
      elbowAngle: 0,
      feet: [0.72, 0.06],
      foot: 180,
    },
    // Knees stay put; the thighs swing forward and the arms reach out straight.
    { t: 0.45, hip: [0.007, 0.353], lean: [84, 0], armAngle: -54.8 },
    { t: 0.55 },
  ],
}
