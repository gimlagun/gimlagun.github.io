// What the scenes that lie on their back declare alike.
import type { SceneChecks } from './types'

export const onItsBench: SceneChecks['planted'] = [
  { point: 'hip', on: 'bench' },
  { point: 'back', on: 'bench' },
  { point: 'head', on: 'bench' },
  { point: 'footL' },
  { point: 'footR' },
]
export const holding = (left: string, right = left): SceneChecks['holds'] => [
  { hand: 'L', what: left },
  { hand: 'R', what: right },
]

export const onTheFloor: SceneChecks['planted'] = [
  { point: 'hip' },
  { point: 'back' },
  { point: 'head' },
  { point: 'footL' },
  { point: 'footR' },
]
