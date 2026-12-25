// Prints the findings of the checks: npx vite-node tools/figures/check.ts <ids or all>
import process from 'node:process'
import { checkExercise } from '@/lib/character/checks/catalog'
import { describeFinding } from '@/lib/character/checks/check'
import { characterScenes } from '@/lib/character/scenes'
import { readArguments, readIds } from './shared'

for (const id of readIds(readArguments().plain)) {
  if (!characterScenes.has(id)) {
    console.log(`${id}: no scene file yet`)
    continue
  }
  const findings = checkExercise(id)
  const open = findings.filter(({ accepted }) => !accepted)
  if (open.length) process.exitCode = 1
  console.log(`${id}: ${open.length} open, ${findings.length - open.length} accepted`)
  for (const finding of findings) console.log(`  ${describeFinding(finding)}`)
}
