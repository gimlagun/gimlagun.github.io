// Summarise the floor / reach checks per exercise: `vite-node scripts/check-animations.ts [id...]`.
//
// A hand target past the arm's reach draws a straight arm, which is how swings and
// lockouts are written, so hands only count when they leave a bar that does not
// follow them. Feet stand on things, so any miss counts.
import {
  findExerciseAnimation,
  frontSkeletonAt,
  poseAt,
  skeletonAt,
  type Vec2,
} from '@/lib/exerciseAnimation'
import { exerciseAnimations } from '@/lib/exerciseAnimations'

const only = process.argv.slice(2)
const FOOT_TOLERANCE = 0.015
// A racked bar sits in the fingers, a little off the wrist.
const BAR_TOLERANCE = 0.075
const distance = (a: Vec2, b: Vec2) => Math.hypot(a[0] - b[0], a[1] - b[1])
const out: Record<string, Map<string, number>> = {}
for (const { catalogId } of exerciseAnimations) {
  if (only.length && !only.includes(catalogId)) continue
  const a = findExerciseAnimation(catalogId)
  if (!a) continue
  for (let f = 0; f <= 96; f++) {
    const t = f / 96
    const s = skeletonAt(a, t)
    const front = a.view === 'front' ? frontSkeletonAt(a, t) : null
    const pose = poseAt(a, t)
    const bad = (message: string, size = 0) => {
      const found = (out[catalogId] ??= new Map())
      found.set(message, Math.max(size, found.get(message) ?? 0))
    }
    // A top view is a floor plan: its second axis is not height.
    const flat = a.view === 'top'
    if (!flat && (front ?? s).head[1] - 0.078 < -0.01) bad('head below floor')
    for (const side of ['L', 'R'] as const) {
      const limb = s.sides[side]
      const drawn = front ? front.sides[side] : limb
      for (const name of ['elbow', 'wrist', 'handTip', 'knee', 'ankle'] as const) {
        if (!flat && drawn[name][1] < -0.01) bad(`${name} below floor`)
      }
      if (!front && !flat && limb.footTip[1] < -0.01) bad('foot tip below floor')
      if (!front && pose.feet) {
        const miss = distance(pose.feet[side], limb.ankle)
        if (miss > FOOT_TOLERANCE) bad('foot target missed', miss)
      }
    }
    if (!front && s.bar && !a.barInHands) {
      const gap = distance(s.bar, s.sides.R.wrist)
      if (gap > BAR_TOLERANCE) bad('bar away from the hand', gap)
    }
  }
}
for (const [id, found] of Object.entries(out)) {
  const lines = [...found].map(([m, size]) => (size ? `${m} by ${size.toFixed(2)}m` : m))
  console.log(`${id}: ${lines.join(', ')}`)
}
console.log(Object.keys(out).length ? 'FAIL' : 'OK')
