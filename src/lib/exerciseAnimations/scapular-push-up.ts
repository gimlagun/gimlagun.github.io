import type { ExerciseAnimation } from '../exerciseAnimation'

export const scapularPushUp: ExerciseAnimation = {
  catalogId: 'scapular-push-up',
  frames: 72,
  keys: [
    {
      // High plank: hands under the shoulders, arms straight, body in one
      // line to the toes. The hands, hips, feet and shoulder joints stay put;
      // only the ribcage travels between the shoulder blades.
      t: 0.0,
      hip: [-0.184, 0.452],
      lean: [71.5, 0],
      scapula: 0,
      hands: [-0.62, 0.06],
      feet: [0.6, 0.19],
      foot: 70,
      wrist: 0,
    },
    // Protraction: push the floor away and round the upper back.
    { t: 0.25, lean: [63, 8], scapula: 0.045 },
    { t: 0.4, lean: [63, 8], scapula: 0.045 },
    // Retraction: the chest sinks and the shoulder blades squeeze together.
    { t: 0.7, lean: [80, -7], scapula: -0.04 },
    { t: 0.85, lean: [80, -7], scapula: -0.04 },
  ],
}
