import { readFileSync } from 'node:fs'
import process from 'node:process'
import { exerciseCatalogById } from '@/data/exercises'
import { characterScenes } from '@/lib/character/scenes'
import { findExerciseAnimation } from '@/lib/exerciseAnimation'

/** The arguments after the script: plain ones, and `--name value` pairs. */
export function readArguments() {
  const plain: string[] = []
  const options = new Map<string, string>()
  const all = process.argv.slice(2)
  for (let i = 0; i < all.length; i += 1) {
    const item = all[i] as string
    if (item.startsWith('--')) {
      options.set(item.slice(2), all[i + 1] ?? '')
      i += 1
    } else plain.push(item)
  }
  // vite-node leaves its own script name in front.
  return { plain: plain.filter((item) => !/tools\/figures\/\w+\.ts$/.test(item)), options }
}

/** The exercises asked for, or every one shown with the character for `all`. */
export function readIds(ids: string[]): string[] {
  if (!ids.length || ids.includes('all')) return [...characterScenes.keys()]
  const unknown = ids.filter((id) => !findExerciseAnimation(id))
  if (unknown.length) throw new Error(`No animation in the catalog: ${unknown.join(', ')}`)
  return ids
}

/** What the app says about an exercise, in English. */
export function textsOf(id: string) {
  const exercise = exerciseCatalogById.get(id)
  const { steps = [], mistakes = [], options = [] } = exercise?.instructions ?? {}
  return {
    name: exercise?.name.en ?? id,
    description: exercise?.description?.en ?? '',
    instructions: [...steps, ...mistakes, ...options].map(({ en }) => en).join(' '),
  }
}

/** The colors of the app, light and dark. */
export function themeCss(): string {
  const css = readFileSync('src/index.css', 'utf8')
  const block = (selector: string) => {
    const start = css.indexOf(`\n${selector} {`)
    return css.slice(start, css.indexOf('\n}', start) + 2)
  }
  return block(':root') + block('.dark')
}

export const escapeHtml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
