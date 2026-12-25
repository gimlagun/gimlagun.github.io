import type { ExerciseAnimation, ExerciseAnimationKey } from '../exerciseAnimation'

/** `MANNEQUIN.thigh`, which cannot be read while the modules are loading. */
const THIGH = 0.4
const KNEE_HEIGHT = 0.06

/** Hips and torso with the thighs tipped forward by `degrees`. */
function fall(degrees: number): Pick<ExerciseAnimationKey, 'hip' | 'lean'> {
  const angle = (degrees * Math.PI) / 180
  return {
    hip: [-THIGH * Math.sin(angle), KNEE_HEIGHT + THIGH * Math.cos(angle)],
    lean: [degrees, 0],
  }
}

export const nordicCurl: ExerciseAnimation = {
  catalogId: 'nordic-curl',
  frames: 120,
  props: [{ kind: 'anklePad' }],
  // The knees stay put and the body falls as one line from knee to head, so the
  // hips follow an arc of one thigh length around them.
  keys: [
    { t: 0.0, ...fall(0), feet: [0.43, 0.09], foot: 180, armAngle: -25, elbowAngle: -110 },
    { t: 0.2, ...fall(20) },
    { t: 0.4, ...fall(45) },
    // The hands catch the floor, then help on the way back up.
    { t: 0.55, ...fall(70), armAngle: 40, elbowAngle: -110 },
    { t: 0.65, ...fall(70) },
    { t: 0.82, ...fall(35), armAngle: -25, elbowAngle: -110 },
  ],
}
