// One picture per exercise with its whole loop from three sides, over the mannequin it replaces:
// npx vite-node tools/figures/pictures.ts <folder> <ids or all> [--moments 8] [--from 0] [--to 1]
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { V3 } from '@/lib/character/body'
import { checkExercise } from '@/lib/character/checks/catalog'
import { describeFinding } from '@/lib/character/checks/check'
import { lostInConversion } from '@/lib/character/checks/lost'
import { draw, projector, type Camera } from '@/lib/character/draw'
import { animationOf, converted, type CharacterScene } from '@/lib/character/scene'
import { characterScenes, sceneBox } from '@/lib/character/scenes'
import { photograph } from './chrome'
import { escapeHtml, readArguments, readIds, textsOf, themeCss } from './shared'

// The figure asks for the motion setting even when its time is fixed.
Object.assign(globalThis, {
  window: {
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  },
})
const { MannequinFigure } = await import('@/components/ExerciseFigure')

const { plain, options } = readArguments()
const [target, ...names] = plain
if (!target) throw new Error('Say where to: pictures.ts <folder> <ids or all>')
const folder = resolve(target)
mkdirSync(folder, { recursive: true })
const number = (name: string, usual: number) => Number(options.get(name) ?? usual)
const [moments, from, to] = [number('moments', 8), number('from', 0), number('to', 1)]
// A whole loop ends where it starts, so its last moment is left out.
const steps = to - from >= 1 ? moments : moments - 1
const times = Array.from({ length: moments }, (_, i) => from + ((to - from) * i) / steps)

/** Lines on the floor every half metre, to judge what stands on it. */
function floorLines(camera: Camera): string {
  const { to: place } = projector(camera)
  const line = (a: V3, b: V3) => {
    const [p, q] = [place(a), place(b)]
    return `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" stroke="#b9bccb" stroke-width=".006"/>`
  }
  return [-1.5, -1, -0.5, 0, 0.5, 1, 1.5]
    .map((k) => line([k, -1, 0], [k, 1, 0]) + line([-1.5, k / 1.5, 0], [1.5, k / 1.5, 0]))
    .join('')
}

function characterSvg(scene: CharacterScene, box: number[], t: number): string {
  const paths = draw(scene.body(t), scene.camera).map(
    ({ d, fill, stroke }) =>
      `<path d="${d}" style="fill:${fill};stroke:${stroke ? fill : 'none'}" stroke-width="${stroke ?? 0}" stroke-linejoin="round"/>`,
  )
  const wall =
    scene.wall === undefined || scene.camera.yaw > 45
      ? ''
      : `<rect x="${scene.wall - 0.05}" y="-3" width=".05" height="3" fill="#d5d7e6"/>`
  return `<svg viewBox="${box.join(' ')}">${floorLines(scene.camera)}${wall}${paths.join('')}</svg>`
}

function pageOf(id: string): string {
  const animation = animationOf(id)
  const listed = characterScenes.get(id)
  if (!listed && animation.view === 'top') {
    throw new Error(`${id} is drawn from above: author its scene first`)
  }
  const scene = listed ?? converted(animation, { camera: { yaw: 30, pitch: 10 }, still: 0 })
  const { yaw, pitch } = scene.camera
  const other = Math.abs(yaw - 60) < 15 ? 90 : 60
  const views: [string, Camera][] = [
    [`own camera (yaw ${yaw}, pitch ${pitch})`, scene.camera],
    ['side-on', { yaw: 0, pitch: 0 }],
    [`from ${other} degrees`, { yaw: other, pitch: 6 }],
  ]
  const label = (t: number) => `<b>${t.toFixed(3).replace(/0$/, '')}</b>`
  const cells = (make: (t: number) => string) =>
    times.map((t) => `<div>${label(t)}${make(t)}</div>`).join('')
  const rows = views.map(([name, camera]) => {
    const seen = { ...scene, camera }
    const box = sceneBox(seen)
    // Tall enough for the shape of the picture, within reason.
    const height = Math.round(Math.max(120, Math.min(330, (1900 / moments) * (box[3] / box[2]))))
    return `<h2>${name}</h2><section style="--h:${height}px">${cells((t) => characterSvg(seen, box, t))}</section>`
  })
  const mannequin = cells((t) =>
    renderToStaticMarkup(
      createElement(MannequinFigure, { catalogId: id, label: '', animation, time: t }),
    ),
  )
  const texts = textsOf(id)
  const found = listed
    ? checkExercise(id).map(describeFinding)
    : [
        'No scene file yet: this is the automatic conversion.',
        ...lostInConversion(animation).map((name) => `The character does not draw: ${name}`),
      ]
  console.log(`${id}:${found.length ? '' : ' no findings'}`)
  for (const line of found) console.log(`  ${line}`)
  return `<!doctype html><meta charset="utf-8"><style>${themeCss()}
body{margin:0;padding:10px;box-sizing:border-box;width:1920px;background:#fff;color:#222;font:17px/1.35 sans-serif}
h1{font-size:24px;margin:0}h2{font-size:15px;margin:8px 0 2px;color:#555}p{margin:3px 0}
section{display:grid;grid-template-columns:repeat(${moments},1fr);gap:3px}
section div{position:relative;background:#f7f8fb}b{position:absolute;left:4px;top:2px;font-size:15px}
svg{display:block;width:100%;height:var(--h)}</style>
<h1>${escapeHtml(texts.name)} (${id}), ${animation.frames} frames</h1>
<p>${escapeHtml(texts.description)}</p><p>${escapeHtml(texts.instructions)}</p>
${rows.join('')}<h2>mannequin (${animation.view ?? 'side'} view)</h2><section style="--h:190px">${mannequin}</section>`
}

const shots = readIds(names).map((id) => {
  const page = join(folder, `${id}.html`)
  writeFileSync(page, pageOf(id))
  return { page, png: join(folder, `${id}.png`) }
})
await photograph(shots, folder)
for (const { png } of shots) console.log(png)
