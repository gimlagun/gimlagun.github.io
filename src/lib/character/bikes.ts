// The painting order of a bike: its frame runs between the legs, which swing past it.
import type { Gear, V3 } from './body'
import { projector } from './draw'
import type { CharacterScene } from './scene'

const pointsOf = (item: Gear): V3[] => {
  if (item.kind === 'rod') return [item.a, item.b]
  if (item.kind === 'band') return item.points
  return item.kind === 'disc' ? [item.at] : []
}

/** Paints the frame and the wheels behind the near leg and in front of the far one, and each crank beside
 * its own leg. By their own middle they would change places with the legs at every turn. For a rider who
 * faces -x. */
export function betweenLegs(scene: CharacterScene): CharacterScene {
  const { to } = projector(scene.camera)
  const mean = (points: V3[]) => points.reduce((sum, p) => sum + to(p).depth, 0) / points.length
  return {
    ...scene,
    body: (t) => {
      const body = scene.body(t)
      const { L, R } = body.legs
      const [near, far] = [mean([L.mid, L.end]), mean([R.mid, R.end])]
      const placed = (item: Gear): Gear => {
        const points = pointsOf(item)
        const y = points[0]?.[1] ?? 1
        const isFrame = points.every((p) => p[1] === 0) && (item.tone || item.kind === 'disc')
        const isCrank = Math.abs(Math.abs(y) - 0.07) < 1e-6 && item.kind === 'band'
        if (!isFrame && !isCrank) return item
        const depth = isFrame ? (near + far) / 2 : y < 0 ? near + 0.01 : far - 0.01
        // The tubes hold the wheel from this side.
        const behind = item.kind === 'disc' ? 0.02 : 0
        return { ...item, back: depth + behind - mean(points) }
      }
      return { ...body, gear: body.gear?.map(placed) }
    },
  }
}
