/**
 * The exercises shown with the character instead of the mannequin: one file each in `scenes/`, named
 * after the exercise. See `docs/exercise-figures.md`.
 */
import { boxCorners, bunOf, PAINT, slabCorners, type Body, type Gear, type V3 } from './body'
import { projector } from './draw'
import type { CharacterScene } from './scene'

// Only `scene` is imported, so the checks declared in the same files stay out of the app.
const files = import.meta.glob<CharacterScene>('./scenes/*.ts', { eager: true, import: 'scene' })

export const characterScenes: ReadonlyMap<string, CharacterScene> = new Map(
  Object.entries(files).map(([path, scene]) => [
    path.slice('./scenes/'.length, -'.ts'.length),
    scene,
  ]),
)

export function findCharacterScene(catalogId: string): CharacterScene | undefined {
  return characterScenes.get(catalogId)
}

/** The edges of a disc, less the margin that every point gets. */
function rim({ at, axis, r }: Extract<Gear, { kind: 'disc' }>): V3[] {
  const out = Math.max(0, r - 0.1)
  return ([0, 1, 2] as const).flatMap((k) =>
    [1, -1].map((way) => {
      const p: V3 = [...at]
      p[k] += way * out * Math.sqrt(Math.max(0, 1 - axis[k] ** 2))
      return p
    }),
  )
}

/** Every point of the body and its equipment that the picture has to hold. */
function extent(body: Body): V3[] {
  const points = [body.head, body.hip]
  for (const side of ['L', 'R'] as const) {
    points.push(body.arms[side].mid, body.arms[side].tip)
    points.push(body.legs[side].mid, ...body.legs[side].shoe)
  }
  if (body.ball) points.push(body.ball)
  if (body.bell) points.push(body.bell)
  for (const item of body.gear ?? []) {
    if (item.kind === 'rod') points.push(item.a, item.b)
    else if (item.kind === 'box') points.push(...boxCorners(item))
    else if (item.kind === 'slab') points.push(...slabCorners(item))
    else if (item.kind === 'band') points.push(...item.points)
    else points.push(...rim(item))
  }
  return points
}

/** left, top, width and height of the picture that holds the whole loop, in metres. */
export function sceneBox({ body, camera, wall }: CharacterScene): [number, number, number, number] {
  const { to } = projector(camera)
  const xs = wall === undefined ? [] : [wall - 0.05]
  const ys = [0.12]
  for (let step = 0; step < 24; step += 1) {
    const now = body(step / 24)
    // The bun sticks out of the head's margin when the figure leans forward.
    ys.push(to(bunOf(now)).y - PAINT.bun - 0.02)
    for (const p of extent(now).map(to)) {
      xs.push(p.x - 0.16, p.x + 0.16)
      ys.push(p.y - 0.16, p.y + 0.1)
    }
  }
  const [x, y] = [Math.min(...xs), Math.min(...ys)]
  return [x, y, Math.max(...xs) - x, Math.max(...ys) - y]
}
