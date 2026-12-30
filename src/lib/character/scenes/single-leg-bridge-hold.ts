import { stoppedAt } from '../stretches'
import { checks, scene as bridge } from './single-leg-glute-bridge'

// The single-leg glute bridge, stopped at the top with the body and the free leg in one line.
export const scene = stoppedAt(bridge, 0.34, 0.15)

export { checks }
