import type { ExerciseAnimation, ExerciseAnimationKey } from '../exerciseAnimation'

/** `MANNEQUIN.thigh`, which cannot be read while the modules are loading. */
const THIGH = 0.4
const KNEE_HEIGHT = 0.06

/** The body leaning back by `degrees` as one line from the knees, arms crossed on the chest. */
function leanBack(degrees: number): Pick<ExerciseAnimationKey, 'hip' | 'lean' | 'armAngle'> {
  const angle = (degrees * Math.PI) / 180
  return {
    hip: [THIGH * Math.sin(angle), KNEE_HEIGHT + THIGH * Math.cos(angle)],
    lean: [-degrees, 0],
    armAngle: -32 - degrees,
  }
}

// The knees and shins stay put, so the hips follow an arc of one thigh length.
export const reverseNordic: ExerciseAnimation = {
  catalogId: 'reverse-nordic',
  frames: 108,
  keys: [
    { t: 0.0, ...leanBack(0), feet: [0.43, 0.09], foot: 180, elbowAngle: -142 },
    { t: 0.15, ...leanBack(8) },
    { t: 0.3, ...leanBack(24) },
    { t: 0.45, ...leanBack(40) },
    { t: 0.58, ...leanBack(50) },
    { t: 0.64, ...leanBack(50) },
    { t: 0.78, ...leanBack(28) },
    { t: 0.9, ...leanBack(8) },
  ],
}
