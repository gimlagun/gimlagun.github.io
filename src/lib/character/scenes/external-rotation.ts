import { BELLY, OUTSIDE, rotation, ROTATION_CHECKS } from '../raises'

// The band comes from the other side, across the belly, and the forearm opens away from it.
export const scene = rotation(BELLY, OUTSIDE, -0.85, 0.38)

export const checks = ROTATION_CHECKS
