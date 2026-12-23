import { findExerciseAnimation, skeletonAt } from '@/lib/exerciseAnimation'
const [id, ...ts] = process.argv.slice(2)
const a = findExerciseAnimation(id)!
for (const t of ts) { const s = skeletonAt(a, Number(t)); const r = (v:number[])=>v.map(x=>x.toFixed(2)).join(','); console.log(t, 'hip', r(s.hip as number[]), JSON.stringify(s, (k,v)=>Array.isArray(v)?v.map((x:number)=>+x.toFixed(2)):v).slice(0,700)) }
