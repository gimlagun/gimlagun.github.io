import type { ExerciseAnimation } from '../exerciseAnimation'

export const hammerCurl: ExerciseAnimation = {
  catalogId: 'hammer-curl',
  frames: 84,
  load: 'dumbbell',
  keys: [
    // Arms extended
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], armAngle: -3, elbowAngle: -5 },
    // Curl all the way up with the elbows pinned to the sides
    { t: 0.45, elbowAngle: -142 },
    { t: 0.55, elbowAngle: -142 },
  ],
}
