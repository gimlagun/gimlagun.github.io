import type { ExerciseAnimation } from '../exerciseAnimation'

export const squatJump: ExerciseAnimation = {
  catalogId: 'squat-jump',
  frames: 60,
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], armAngle: 0, elbowAngle: -10 },
    // Sit back with the arms swung behind.
    { t: 0.2, hip: [0.16, 0.45], lean: [20, 8], armAngle: 55 },
    // Explode up onto the toes as the arms swing forward.
    {
      t: 0.3,
      hip: [-0.03, 1.0],
      lean: [6, 0],
      feet: [0, 0.18],
      foot: 50,
      armAngle: -100,
    },
    // Airborne, the legs straight.
    { t: 0.4, hip: [-0.02, 1.26], feet: [-0.02, 0.45], foot: 40, armAngle: -145 },
    // Land on the toes and sink into the squat again.
    { t: 0.5, hip: [0.1, 0.6], lean: [24, 8], feet: [0, 0.09], foot: 0, armAngle: 30 },
    { t: 0.58, hip: [0.16, 0.45], lean: [20, 8], armAngle: 55 },
    // Stand tall to reset.
    { t: 0.75, hip: [0, 0.92], lean: [0, 0], armAngle: 0 },
  ],
}
