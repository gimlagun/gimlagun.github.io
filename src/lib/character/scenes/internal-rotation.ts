import { BELLY, OUTSIDE, rotation, ROTATION_CHECKS } from '../raises'

// The band comes from the side of the working arm, and the forearm closes across the belly.
export const scene = rotation(OUTSIDE, BELLY, 1.05, 0.38)

export const checks = ROTATION_CHECKS
