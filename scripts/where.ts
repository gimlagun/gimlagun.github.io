import { findExerciseAnimation, skeletonAt, poseAt } from '@/lib/exerciseAnimation'
const [id, tol='0.06'] = process.argv.slice(2)
const a = findExerciseAnimation(id)!
for (let f = 0; f <= 96; f += 2) { const t=f/96, s=skeletonAt(a,t), p=poseAt(a,t); const m:string[]=[]
 for (const side of ['L','R'] as const){ const l=s.sides[side]
  if(p.hands){const d=Math.hypot(p.hands[side][0]-l.wrist[0],p.hands[side][1]-l.wrist[1]); if(d>+tol)m.push(`${side}hand ${d.toFixed(2)}`)}
  if(p.feet){const d=Math.hypot(p.feet[side][0]-l.ankle[0],p.feet[side][1]-l.ankle[1]); if(d>+tol)m.push(`${side}foot ${d.toFixed(2)}`)} }
 if(m.length) console.log(t.toFixed(2), m.join(' ')) }
