import type { ExerciseAnimation } from '../exerciseAnimation'

export const snapDown: ExerciseAnimation = {
  catalogId: 'snap-down',
  frames: 120,
  keys: [
    { t: 0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], foot: 0, armAngle: 0, elbowAngle: -10 },
    { t: 0.03, hip: [0, 0.92] },
    // Tall on the toes, the arms up.
    { t: 0.2, hip: [-0.03, 0.99], feet: [0, 0.16], foot: 32, armAngle: -168 },
    { t: 0.27, hip: [-0.03, 0.99] },
    // Drop fast into a shallow squat and hold it.
    { t: 0.35, hip: [0.13, 0.6], lean: [22, 8], feet: [0, 0.09], foot: 0, armAngle: 34 },
    { t: 0.75, hip: [0.13, 0.6] },
    { t: 0.9, hip: [0, 0.92], lean: [0, 0], armAngle: 0 },
  ],
}
