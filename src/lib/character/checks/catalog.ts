import { animationOf, type CharacterScene } from '../scene'
import { characterScenes } from '../scenes'
import { checkScene, type Finding, type SceneChecks } from './check'

const declared = import.meta.glob<SceneChecks>('../scenes/*.ts', { eager: true, import: 'checks' })

/** What each scene says about its contacts. */
export const sceneChecks: ReadonlyMap<string, SceneChecks | undefined> = new Map(
  Object.entries(declared).map(([path, checks]) => [
    path.slice('../scenes/'.length, -'.ts'.length),
    checks,
  ]),
)

/** The findings of a listed exercise. */
export function checkExercise(catalogId: string): Finding[] {
  const scene: CharacterScene | undefined = characterScenes.get(catalogId)
  const checks = sceneChecks.get(catalogId)
  if (!scene || !checks) {
    throw new Error(`No scene with checks: src/lib/character/scenes/${catalogId}.ts`)
  }
  return checkScene(scene, animationOf(catalogId).frames, checks)
}
