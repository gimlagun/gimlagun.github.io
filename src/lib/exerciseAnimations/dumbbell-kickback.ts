import type { ExerciseAnimation } from '../exerciseAnimation'

export const dumbbellKickback: ExerciseAnimation = {
  catalogId: 'dumbbell-kickback',
  frames: 48,
  load: 'dumbbell',
  keys: [
    // Hinged forward, upper arm parallel to the torso, elbow bent 90 degrees
    {
      t: 0.0,
      hip: [0.15, 0.72],
      lean: [55, 10],
      feet: [0, 0.09],
      hands: [0.0, 0.55],
    },
    // Extend the elbow, forearm in line with the back
    { t: 0.45, hands: [0.32, 0.8] },
    { t: 0.55, hands: [0.32, 0.8] },
  ],
}
