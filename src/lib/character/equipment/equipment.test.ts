// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { exerciseAnimations } from '@/lib/exerciseAnimations'
import { lostInConversion } from '../checks/lost'
import { lift, liftFront } from '../lift'
import { pieces } from './index'

const convertible = exerciseAnimations.filter(
  (animation) => !lostInConversion(animation).length && pieces(animation, 'side').length,
)

describe('equipment', () => {
  it('draws something for every piece that counts as drawn', () => {
    const missing = convertible.flatMap((animation) => {
      const toBody = animation.view === 'front' ? liftFront : lift
      const bodies = [0, 0.25, 0.5, 0.75].map((t) => toBody(animation, t))
      const drawn = new Set(bodies.flatMap(({ gear = [] }) => gear.map(({ name }) => name)))
      const held = bodies.some(({ ball, bell }) => ball ?? bell)
      return pieces(animation, animation.view === 'front' ? 'front' : 'side')
        .map(({ name }) => ({ name: name.replace('-end', '') }))
        .filter(({ name }) => !held && ![...drawn].some((item) => item?.startsWith(name)))
        .map(({ name }) => `${animation.catalogId}: ${name}`)
    })
    expect(missing).toEqual([])
  })

  it('counts a top view as lost, since nothing can be converted from it', () => {
    const top = exerciseAnimations.find(({ view }) => view === 'top')
    expect(top && lostInConversion(top)).toHaveLength(1)
  })
})
