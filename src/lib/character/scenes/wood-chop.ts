import type { V3 } from '../body'
import { CHOP_CHECKS, chopping } from '../chops'
import { cableTo } from '../keys'

const PULLEY: V3 = [-1, -0.32, 2]
export const scene = chopping(({ arms }) => [
  { kind: 'rod', a: [PULLEY[0], PULLEY[1], 0], b: PULLEY, r: 0.03, name: 'column' },
  ...cableTo(PULLEY, arms),
])

export const checks = CHOP_CHECKS
