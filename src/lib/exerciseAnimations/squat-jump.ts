import type { ExerciseAnimation } from '../exerciseAnimation'

export const squatJump: ExerciseAnimation = {
  catalogId: 'squat-jump',
  frames: 96,
  keys: [
    { t: 0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], armAngle: 0, elbowAngle: -10 },
    { t: 0.04, hip: [0, 0.92] },
    // Sit back with the arms swung behind.
    { t: 0.19, hip: [0.16, 0.45], lean: [20, 8], armAngle: 55 },
    // Explode up onto the toes as the arms swing forward.
    {
      t: 0.31,
      hip: [-0.03, 1.0],
      lean: [6, 0],
      feet: [0, 0.18],
      foot: 50,
      armAngle: -100,
    },
    // Airborne, the legs straight.
    { t: 0.375, hip: [-0.02, 1.26], feet: [-0.02, 0.45], foot: 40, armAngle: -145 },
    // Land softly and hold it.
    { t: 0.46, hip: [0.1, 0.7], lean: [18, 6], feet: [0, 0.09], foot: 0, armAngle: -60 },
    { t: 0.56, hip: [0.14, 0.56], lean: [20, 8], armAngle: -45 },
    { t: 0.69, hip: [0.14, 0.56] },
    // Stand up before the next one.
    { t: 0.875, hip: [0, 0.92], lean: [0, 0], armAngle: 0 },
  ],
}
