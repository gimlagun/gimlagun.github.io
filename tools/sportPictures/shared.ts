// What the pictures of the sport pages share.
import { add, type Body, type V3 } from '@/lib/character/body'
import type { projector } from '@/lib/character/draw'

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
/** `k` of the way from one color to the other. */
export const blend = (a: string, b: string, k: number) =>
  `#${hex(a)
    .map((v, i) =>
      Math.round(v + ((hex(b)[i] as number) - v) * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`

/** Draws a strip round the head, `up` from its middle, between two angles from the nose. */
export const stripOf =
  ({ head, face: { f, l, u } }: Body, cam: ReturnType<typeof projector>) =>
  (up: number, from: number, to: number, r: number): string => {
    const points = Array.from({ length: 25 }, (_, i) => {
      const a = ((from + ((to - from) * i) / 24) * Math.PI) / 180
      const way = add(add([0, 0, 0] as V3, f, Math.cos(a)), l, Math.sin(a))
      return { at: cam.to(add(add(head, way, r), u, up)), seen: cam.facing(way) > 0.18 }
    }).filter((point) => point.seen)
    return `M${points.map(({ at }) => `${at.x.toFixed(4)} ${at.y.toFixed(4)}`).join('L')}`
  }

export const line = (d: string, color: string, width: number, cap = 'round') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="${cap}" stroke-linejoin="round"/>`
