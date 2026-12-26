import type { ExerciseAnimation } from '../exerciseAnimation'

export const reverseCurl: ExerciseAnimation = {
  catalogId: 'reverse-curl',
  frames: 84,
  barInHands: true,
  keys: [
    // Overhand grip on the bar, arms extended
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], armAngle: -8, elbowAngle: -5 },
    // Curl all the way up with the elbows pinned to the sides
    { t: 0.45, elbowAngle: -137, lean: [-3, 0] },
    { t: 0.55, elbowAngle: -137, lean: [-3, 0] },
  ],
}
