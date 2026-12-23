import type { ExerciseAnimation } from '../exerciseAnimation'

export const goodMorning: ExerciseAnimation = {
  catalogId: 'good-morning',
  frames: 72,
  band: 'shoulders',
  keys: [
    // Standing tall, hands holding the band at the shoulders. The arms are
    // driven by angle, turning as much as the torso so the hands stay put on it.
    { t: 0.0, hip: [0, 0.92], lean: [4, 0], feet: [0, 0.09], armAngle: 9, elbowAngle: -155 },
    // Hips back with soft knees and a flat back.
    { t: 0.45, hip: [0.22, 0.86], lean: [55, 12], armAngle: 72 },
    { t: 0.55, hip: [0.22, 0.86], lean: [55, 12], armAngle: 72 },
  ],
}
