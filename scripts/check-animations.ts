// Summarise the floor / reach checks of exerciseAnimation.test.ts per exercise.
import { exerciseCatalog } from '@/data/exercises'
import { findExerciseAnimation, frontSkeletonAt, poseAt, skeletonAt } from '@/lib/exerciseAnimation'
const only = process.argv.slice(2)
const out: Record<string, Set<string>> = {}
const TOL = Number(process.env.TOL ?? 0.01)
for (const ex of exerciseCatalog) {
  if (only.length && !only.includes(ex.id)) continue
  if (!(ex.equipment.length === 1 && ex.equipment[0] === 'bodyweight') && !only.length) continue
  const a = findExerciseAnimation(ex.id)
  if (!a) continue
  for (let f = 0; f <= 96; f++) {
    const t = f / 96, s = skeletonAt(a, t), fr = a.view === 'front' ? frontSkeletonAt(a, t) : null, p = poseAt(a, t)
    const bad = (m: string) => (out[ex.id] ??= new Set()).add(m)
    if ((fr ? fr.head : s.head)[1] - 0.078 < -0.01) bad('head below floor')
    for (const side of ['L', 'R'] as const) {
      const l = s.sides[side], d = fr ? fr.sides[side] : l
      for (const [n, j] of [['elbow', d.elbow], ['wrist', d.wrist], ['hand', d.handTip], ['knee', d.knee], ['ankle', d.ankle]] as const) if (j[1] < -0.01) bad(`${n} below floor`)
      if (!fr && l.footTip[1] < -0.01) bad('foot tip below floor')
      if (p.hands && Math.hypot(p.hands[side][0] - l.wrist[0], p.hands[side][1] - l.wrist[1]) > TOL) bad(`hand target off by ${Math.hypot(p.hands[side][0] - l.wrist[0], p.hands[side][1] - l.wrist[1]).toFixed(2)}m`)
      if (p.feet && Math.hypot(p.feet[side][0] - l.ankle[0], p.feet[side][1] - l.ankle[1]) > TOL) bad(`foot target off by ${Math.hypot(p.feet[side][0] - l.ankle[0], p.feet[side][1] - l.ankle[1]).toFixed(2)}m`)
    }
  }
}
for (const [id, m] of Object.entries(out)) console.log(`${id}: ${[...m].join(', ')}`)
console.log(Object.keys(out).length ? 'FAIL' : 'OK')
