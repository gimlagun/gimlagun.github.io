import type { ExerciseAnimationKey, Vec2 } from '../exerciseAnimation'

/** Bottom bracket, the center the pedals circle. */
export const BIKE_CRANK: Vec2 = [0.05, 0.28]
export const BIKE_CRANK_RADIUS = 0.17
/** Axle of the air bike's fan, and the low pivot its levers swing on. */
export const AIR_BIKE_FAN: Vec2 = [-0.53, 0.35]
export const AIR_BIKE_LEVER_PIVOT: Vec2 = [-0.46, 0.33]

/** High enough that the knee stays slightly bent at the bottom of the stroke. */
const HIP: Vec2 = [0.27, 1]
/** Ball of a flat foot from its ankle: how far forward and below. */
const BALL_FORWARD = 0.11
const BALL_DEPTH = 0.09

const toRadians = (degrees: number) => (degrees * Math.PI) / 180

/** Pedal position at a crank angle: 0 is the top, turning forward (-x). */
function pedalAt(angle: number): Vec2 {
  return [
    BIKE_CRANK[0] - BIKE_CRANK_RADIUS * Math.sin(angle),
    BIKE_CRANK[1] + BIKE_CRANK_RADIUS * Math.cos(angle),
  ]
}

/** Toes-down pitch of the foot: nearly flat going forward, heel up coming back. */
const pitchAt = (angle: number) => 15 - 12 * Math.sin(angle)

/** Ankle that puts the ball of the foot on the pedal. */
function ankleAt(angle: number): Vec2 {
  const [x, y] = pedalAt(angle)
  const pitch = toRadians(pitchAt(angle))
  return [
    x + BALL_FORWARD * Math.cos(pitch) - BALL_DEPTH * Math.sin(pitch),
    y + BALL_FORWARD * Math.sin(pitch) + BALL_DEPTH * Math.cos(pitch),
  ]
}

export type PedallingOptions = {
  /** Keys in the loop, one per frame: one turn of the cranks. */
  frames: number
  /** Lower-spine and chest lean in degrees. */
  lean: [number, number]
  /** Hand targets at a crank angle. */
  hands: (angle: number) => ExerciseAnimationKey['hands']
}

/**
 * One turn of the cranks, the legs half a turn apart. There is a key on every
 * frame so the pedals follow a true circle at a steady speed, without the
 * easing between keys showing.
 */
export function pedalling({ frames, lean, hands }: PedallingOptions): ExerciseAnimationKey[] {
  return Array.from({ length: frames }, (_, frame) => {
    const angle = (frame / frames) * 2 * Math.PI
    const opposite = angle + Math.PI
    return {
      t: frame / frames,
      hip: HIP,
      lean,
      hands: hands(angle),
      feet: { L: ankleAt(angle), R: ankleAt(opposite) },
      foot: { L: pitchAt(angle), R: pitchAt(opposite) },
    }
  })
}
