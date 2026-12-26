import type { ExerciseAnimation } from '../exerciseAnimation'

export const spiderCurl: ExerciseAnimation = {
  catalogId: 'spider-curl',
  frames: 84,
  barInHands: true,
  props: [{ kind: 'bench', at: [0.0, 0.62], angle: 50, length: 0.5 }],
  keys: [
    // Chest on the incline bench, arms extended straight down
    { t: 0.0, hip: [0.12, 0.8], lean: [35, 15], feet: [0.05, 0.09], armAngle: 0, elbowAngle: -5 },
    // Curl with the upper arms vertical
    { t: 0.45, elbowAngle: -140 },
    { t: 0.55, elbowAngle: -140 },
  ],
}
