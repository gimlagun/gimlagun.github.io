// Which exercises show the character, which could be converted today, and what blocks the rest:
// npx vite-node tools/figures/coverage.ts
import { checkExercise } from '@/lib/character/checks/catalog'
import { lostInConversion } from '@/lib/character/checks/lost'
import { characterScenes } from '@/lib/character/scenes'
import { poseAt, type ExerciseAnimation } from '@/lib/exerciseAnimation'
import { exerciseAnimations } from '@/lib/exerciseAnimations'

const group = (pairs: [string, string][]) => {
  const groups = new Map<string, string[]>()
  for (const [name, id] of pairs) groups.set(name, [...(groups.get(name) ?? []), id])
  return [...groups].sort((a, b) => b[1].length - a[1].length)
}
const print = (groups: [string, string[]][]) => {
  for (const [name, ids] of groups) console.log(`  ${name}, ${ids.length}: ${ids.join(' ')}`)
}

/** What makes an exercise harder to convert. */
function kindOf(animation: ExerciseAnimation): string {
  if (animation.view === 'front') return 'front view'
  const poses = Array.from({ length: 24 }, (_, i) => poseAt(animation, i / 24))
  if (poses.some(({ twist }) => twist !== 0)) return 'turns: better authored'
  const uneven = (sides: { L: unknown; R: unknown } | null) =>
    sides !== null && JSON.stringify(sides.L) !== JSON.stringify(sides.R)
  const oneSided =
    animation.loadSide !== undefined ||
    poses.some((p) => [p.hands, p.feet, p.armAngle, p.elbowAngle].some(uneven))
  return oneSided ? 'side view, one side differs' : 'side view, both sides alike'
}

const open = exerciseAnimations.filter(({ catalogId }) => !characterScenes.has(catalogId))
const lost = new Map(open.map((animation) => [animation, lostInConversion(animation)]))
const ready = open.filter((animation) => !lost.get(animation)?.length)
const blocked = open.filter((animation) => lost.get(animation)?.length)
const done = [...characterScenes.keys()]
const todo = done.filter((id) => checkExercise(id).some((finding) => finding.todo))

console.log(`${exerciseAnimations.length} animated exercises`)
console.log(`\nDone, ${done.length}: ${done.join(' ')}`)
console.log(`  of which with faults to fix, ${todo.length}: ${todo.join(' ')}`)
console.log(`\nConvertible with nothing lost, ${ready.length}`)
print(group(ready.map((animation) => [kindOf(animation), animation.catalogId])))
console.log(`\nBlocked, ${blocked.length}, by what is not drawn (an exercise can be in several)`)
print(
  group(
    blocked.flatMap((animation) =>
      [...new Set(lost.get(animation))].map((name): [string, string] => [
        name,
        animation.catalogId,
      ]),
    ),
  ),
)
