import { strokeChecks, strokes } from '../rowing'

// The hard minute: the same stroke, faster.
export const scene = strokes('rowing-intervals')
export const checks = strokeChecks(28)
