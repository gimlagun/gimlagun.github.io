import type { ExerciseAnimation } from '../exerciseAnimation'

export const dumbbellKickback: ExerciseAnimation = {
  catalogId: 'dumbbell-kickback',
  frames: 84,
  load: 'dumbbell',
  loadSide: 'L',
  keys: [
    // Hinged forward, upper arm parallel to the torso, elbow bent 90 degrees
    {
      t: 0.0,
      hip: [0.15, 0.72],
      lean: [55, 10],
      feet: [0, 0.09],
      // The free hand braces on the thigh.
      hands: { L: [0.0, 0.55], R: [-0.03, 0.5] },
    },
    // Extend the elbow, forearm in line with the back
    { t: 0.45, hands: { L: [0.32, 0.8], R: [-0.03, 0.5] } },
    { t: 0.55, hands: { L: [0.32, 0.8], R: [-0.03, 0.5] } },
  ],
}
