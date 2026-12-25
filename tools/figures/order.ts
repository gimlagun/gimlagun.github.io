// Lists what jumps in front of or behind something else during the loop, where it can be seen:
// npx vite-node tools/figures/order.ts <ids or all> [--least 4]
// Each line has the two parts, the loop times of the changes and how many cm² change color at most.
import { draw, type Shape } from '@/lib/character/draw'
import { animationOf } from '@/lib/character/scene'
import { characterScenes } from '@/lib/character/scenes'
import { readArguments, readIds } from './shared'

type Point = readonly [x: number, y: number]
/** What a shape covers, as closed outlines, and half the width of its painted edge. */
type Outline = { rings: Point[][]; edge: number; box: [number, number, number, number] }

/** Side of the squares that an overlap is measured with, in metres. */
const CELL = 0.01

/** The end of an SVG arc of a circle, and points on the way to it. */
function arc([x, y]: Point, r: number, large: boolean, sweep: boolean, [u, v]: Point): Point[] {
  const [dx, dy] = [(u - x) / 2, (v - y) / 2]
  const half = Math.hypot(dx, dy)
  if (half < 1e-6) return [[u, v]]
  const off = (Math.sqrt(Math.max(0, r * r - half * half)) / half) * (large === sweep ? -1 : 1)
  const [cx, cy] = [x + dx - off * dy, y + dy + off * dx]
  const from = Math.atan2(y - cy, x - cx)
  const turn = 2 * Math.PI
  const way = (((Math.atan2(v - cy, u - cx) - from) % turn) + turn) % turn
  const span = sweep ? way : way - turn
  const real = Math.max(r, half)
  return Array.from({ length: 8 }, (_, i): Point => {
    const a = from + (span * (i + 1)) / 8
    return [cx + real * Math.cos(a), cy + real * Math.sin(a)]
  })
}

/** Reads the few path commands that `draw` writes. */
function outlineOf({ d, stroke = 0 }: Shape): Outline {
  const rings: Point[][] = []
  for (const [, command = '', rest = ''] of d.matchAll(/([MLAaz])([^MLAaz]*)/g)) {
    const n = (rest.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number)
    const at = (i: number): Point => [n[i] ?? 0, n[i + 1] ?? 0]
    const ring = rings.at(-1) ?? []
    const last = ring.at(-1) ?? [0, 0]
    if (command === 'M') rings.push([at(0)])
    else if (command === 'L') ring.push(at(0))
    else if (command === 'A' || command === 'a') {
      const [x, y] = at(5)
      const end: Point = command === 'a' ? [last[0] + x, last[1] + y] : [x, y]
      ring.push(...arc(last, n[0] ?? 0, n[3] === 1, n[4] === 1, end))
    }
  }
  const edge = stroke / 2
  const [xs, ys] = [rings.flat().map(([x]) => x), rings.flat().map(([, y]) => y)]
  return {
    rings,
    edge,
    box: [
      Math.min(...xs) - edge,
      Math.max(...xs) + edge,
      Math.min(...ys) - edge,
      Math.max(...ys) + edge,
    ],
  }
}

function covers({ rings, edge, box }: Outline, x: number, y: number): boolean {
  if (x < box[0] || x > box[1] || y < box[2] || y > box[3]) return false
  return rings.some((ring) => {
    let inside = false
    for (let i = 0; i < ring.length; i += 1) {
      const [[ax, ay], [bx, by]] = [ring.at(i - 1) as Point, ring[i] as Point]
      if (ay > y !== by > y && x < ax + ((y - ay) * (bx - ax)) / (by - ay)) inside = !inside
      if (edge > 0) {
        const [dx, dy] = [bx - ax, by - ay]
        const share = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)
        const u = Math.max(0, Math.min(1, share))
        if (Math.hypot(ax + u * dx - x, ay + u * dy - y) <= edge) return true
      }
    }
    return inside
  })
}

const PARTS: [RegExp, string, string][] = [
  [/^(hair|face|nose|bun|neck)$/, 'head', 'head'],
  [/^(shirt|front|seat)$/, 'trunk', 'trunk'],
  [/^(upper|sleeve)[LR]$/, 'upper arm', 'arm'],
  [/^fore[LR]$/, 'forearm', 'arm'],
  [/^(thigh|short)[LR]$/, 'thigh', 'leg'],
  [/^(shin|shoe)[LR]$/, 'lower leg', 'leg'],
]

/** The name of a shape for people, and the limb or thing it belongs to. */
function partOf(id: string, gear: readonly { name?: string }[]): { name: string; whole: string } {
  const index = /^gear(\d+)/.exec(id)?.[1]
  if (index !== undefined) {
    const name = gear[Number(index)]?.name ?? 'equipment'
    return { name: `${name} (piece ${index})`, whole: name }
  }
  const part = PARTS.find(([ids]) => ids.test(id))
  if (!part) return { name: id, whole: id }
  const side = id.endsWith('L') ? 'left ' : id.endsWith('R') ? 'right ' : ''
  return { name: side + part[1], whole: side + part[2] }
}

type Change = { times: Set<string>; most: number }

function changesOf(id: string, least: number): Map<string, Change> {
  const scene = characterScenes.get(id)
  const found = new Map<string, Change>()
  if (!scene) return found
  const { frames } = animationOf(id)
  const at = (frame: number) => {
    const body = scene.body((frame % frames) / frames)
    return { shapes: draw(body, scene.camera), gear: body.gear ?? [] }
  }
  let before = at(0)
  for (let frame = 1; frame <= frames; frame += 1) {
    const now = at(frame)
    const place = new Map(before.shapes.map((shape, i) => [shape.id, i]))
    const { shapes } = now
    const parts = shapes.map((shape) => partOf(shape.id, now.gear))
    const outlines = shapes.map(outlineOf)
    const together = new Map<string, number>()
    for (let low = 0; low < shapes.length; low += 1) {
      for (let high = low + 1; high < shapes.length; high += 1) {
        const [a, b] = [shapes[low] as Shape, shapes[high] as Shape]
        const [was, other] = [place.get(a.id), place.get(b.id)]
        if (was === undefined || other === undefined || was < other || a.fill === b.fill) continue
        const [first, second] = [parts[low], parts[high]]
        if (!first || !second || first.whole === second.whole) continue
        const [p, q] = [outlines[low] as Outline, outlines[high] as Outline]
        const above = outlines.slice(high + 1)
        // Only where nothing else lies over the two, not even something between them.
        const hidden = [...outlines.slice(low + 1, high), ...above]
        let cells = 0
        const [left, right] = [Math.max(p.box[0], q.box[0]), Math.min(p.box[1], q.box[1])]
        const [top, bottom] = [Math.max(p.box[2], q.box[2]), Math.min(p.box[3], q.box[3])]
        for (let x = left + CELL / 2; x < right; x += CELL) {
          for (let y = top + CELL / 2; y < bottom; y += CELL) {
            if (!covers(p, x, y) || !covers(q, x, y)) continue
            if (!hidden.some((item) => covers(item, x, y))) cells += 1
          }
        }
        const pair = [first.name, second.name].sort().join(' / ')
        if (cells) together.set(pair, (together.get(pair) ?? 0) + cells * CELL * CELL * 1e4)
      }
    }
    for (const [pair, area] of together) {
      if (area < least) continue
      const change = found.get(pair) ?? { times: new Set(), most: 0 }
      change.times.add(((frame % frames) / frames).toFixed(3))
      change.most = Math.max(change.most, area)
      found.set(pair, change)
    }
    before = now
  }
  return found
}

const { plain, options } = readArguments()
const least = Number(options.get('least') ?? 4)
for (const id of readIds(plain)) {
  if (!characterScenes.has(id)) {
    console.log(`${id}: no scene file yet`)
    continue
  }
  const changes = [...changesOf(id, least)].sort(([, a], [, b]) => b.most - a.most)
  console.log(`${id}: ${changes.length || 'no'} pairs change order`)
  for (const [pair, { times, most }] of changes) {
    console.log(`  ${pair}: at ${[...times].join(', ')} (${Math.round(most)} cm²)`)
  }
}
