import type { ExerciseAnimation } from '../exerciseAnimation'

export const inclineDumbbellCurl: ExerciseAnimation = {
  catalogId: 'incline-dumbbell-curl',
  frames: 84,
  load: 'dumbbell',
  props: [{ kind: 'bench', at: [0.41, 0.68], angle: -57, length: 0.25 }],
  keys: [
    // Reclined on the incline bench, arms extended straight down behind the torso
    { t: 0.0, hip: [0.22, 0.56], lean: [-33, 0], feet: [-0.25, 0.09], armAngle: 0, elbowAngle: -5 },
    // Curl up, upper arms staying back
    { t: 0.45, elbowAngle: -137 },
    { t: 0.55, elbowAngle: -137 },
  ],
}
