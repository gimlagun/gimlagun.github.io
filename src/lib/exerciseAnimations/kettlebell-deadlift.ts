import type { ExerciseAnimation } from '../exerciseAnimation'

export const kettlebellDeadlift: ExerciseAnimation = {
  catalogId: 'kettlebell-deadlift',
  frames: 72,
  load: 'kettlebell',
  loadUpright: true,
  // The arms are driven by angle so they hang straight through the whole pull.
  keys: [
    // Hinged over the kettlebell between the feet, back flat, arms long.
    {
      t: 0,
      hip: [0.24, 0.627],
      lean: [60, 6],
      feet: [0, 0.09],
      armAngle: 12.8,
      elbowAngle: 0,
      wrist: 90,
    },
    // Halfway up the knees and hips extend together.
    { t: 0.22, hip: [0.13, 0.796], lean: [34, 5], armAngle: 10 },
    // Standing tall with the bell in front of the thighs.
    { t: 0.45, hip: [0, 0.92], lean: [-2, 0], armAngle: -6 },
    { t: 0.55, hip: [0, 0.92], lean: [-2, 0], armAngle: -6 },
    { t: 0.78, hip: [0.13, 0.796], lean: [34, 5], armAngle: 10 },
    { t: 0.95, hip: [0.24, 0.627], lean: [60, 6], armAngle: 12.8 },
  ],
}
