// The side that each scene says it shows, to compare with the picture: the figure's own left arm and leg
// are painted red and the right ones blue. Only per-side exercises are drawn.
// npx vite-node tools/figures/sides.ts <folder> <ids or all>
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { exerciseCatalogById } from '@/data/exercises'
import { draw } from '@/lib/character/draw'
import type { CharacterScene } from '@/lib/character/scene'
import { characterScenes, sceneBox } from '@/lib/character/scenes'
import { photograph } from './chrome'
import { escapeHtml, readArguments, readIds, textsOf, themeCss } from './shared'

const MOMENTS = 6
const ROWS_PER_SHEET = 6
const LIMB = /^(?:thigh|short|shin|shoe|upper|sleeve|fore|hand)\w*([LR])/

const [target, ...names] = readArguments().plain
if (!target) throw new Error('Say where to: sides.ts <folder> <ids or all>')
const folder = resolve(target)
mkdirSync(folder, { recursive: true })

function picture(scene: CharacterScene, t: number): string {
  const paths = draw(scene.body(t), scene.camera).map(({ id, d, fill, stroke }) => {
    const side = LIMB.exec(id)?.[1]
    const color = side === 'L' ? '#d92626' : side === 'R' ? '#2563eb' : fill
    return `<path d="${d}" style="fill:${color};stroke:${stroke ? color : 'none'}" stroke-width="${stroke ?? 0}"/>`
  })
  return `<div><b>${t.toFixed(2)}</b><svg viewBox="${sceneBox(scene).join(' ')}">${paths.join('')}</svg></div>`
}

const rows = readIds(names).flatMap((id) => {
  const scene = characterScenes.get(id)
  if (!scene || !exerciseCatalogById.get(id)?.perSide) return []
  const { name, description } = textsOf(id)
  const cells = Array.from({ length: MOMENTS }, (_, i) => picture(scene, i / MOMENTS)).join('')
  const title = `${id}: <mark>${scene.shows ?? 'not said'}</mark>`
  return `<h2>${title} <small>${escapeHtml(`${name}. ${description}`)}</small></h2><section>${cells}</section>`
})

const sheets: { page: string; png: string }[] = []
for (let from = 0; from < rows.length; from += ROWS_PER_SHEET) {
  const name = `sides-${String(sheets.length + 1).padStart(2, '0')}`
  const page = join(folder, `${name}.html`)
  writeFileSync(
    page,
    `<!doctype html><meta charset="utf-8"><style>${themeCss()}
body{margin:0;padding:10px;box-sizing:border-box;width:1920px;background:#fff;color:#222;font:17px sans-serif}
h2{font-size:22px;margin:8px 0 2px}small{font-weight:400;font-size:15px;color:#555}
section{display:grid;grid-template-columns:repeat(${MOMENTS},1fr);gap:3px}
section div{position:relative;background:#f7f8fb}b{position:absolute;left:4px;top:2px;font-size:15px}
svg{display:block;width:100%;height:230px}</style>${rows.slice(from, from + ROWS_PER_SHEET).join('')}`,
  )
  sheets.push({ page, png: join(folder, `${name}.png`) })
}
await photograph(sheets, folder)
for (const { png } of sheets) console.log(png)
