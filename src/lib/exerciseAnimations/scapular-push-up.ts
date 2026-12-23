import type { ExerciseAnimation } from '../exerciseAnimation'

export const scapularPushUp: ExerciseAnimation = {
  catalogId: 'scapular-push-up',
  frames: 60,
  keys: [
    {
      // High plank: hands under the shoulders, arms straight, body in one
      // line to the toes. Only the chest angle moves (protraction and
      // retraction of the shoulder blades); the shoulder stays over the hand.
      t: 0.0,
      hip: [-0.201, 0.407],
      lean: [65.5, 0],
      hands: [-0.62, 0.06],
      feet: [0.55, 0.06],
      foot: 160,
      wrist: 0,
    },
    // Push the floor away: the upper back rounds and the chest sinks.
    { t: 0.3, hip: [-0.193, 0.43], lean: [65.5, 6] },
    // Release: the shoulder blades retract and the chest lifts.
    { t: 0.55, hip: [-0.209, 0.393], lean: [65.5, -4] },
    { t: 0.75, hip: [-0.201, 0.407], lean: [65.5, 0] },
  ],
}
