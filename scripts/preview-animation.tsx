// Usage: vite-node preview.tsx <id> [<id>...]  -> writes $OUT/<id>.png (8 frames in a grid)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
;(globalThis as any).window = {
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
}
import { renderToStaticMarkup } from 'react-dom/server'
import { writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const { ExerciseFigure } = await import('@/components/ExerciseFigure')
const { findExerciseAnimation } = await import('@/lib/exerciseAnimation')

const out = process.env.OUT ?? join(tmpdir(), 'gimlagun-animations')
execFileSync('mkdir', ['-p', out])
const { exerciseAnimations } = await import('@/lib/exerciseAnimations')
// Unregistered modules: pass a file path (src/lib/exerciseAnimations/foo.ts) instead of an id.
const ids: string[] = []
for (const arg of process.argv.slice(2)) {
  if (!arg.endsWith('.ts')) {
    ids.push(arg)
    continue
  }
  const mod = await import(`${process.cwd()}/${arg}`)
  const anim = Object.values(mod)[0] as { catalogId: string }
  const i = exerciseAnimations.findIndex((a) => a.catalogId === anim.catalogId)
  if (i >= 0) exerciseAnimations.splice(i, 1)
  exerciseAnimations.push(anim as never)
  ids.push(anim.catalogId)
}
for (const id of ids) {
  if (!findExerciseAnimation(id)) {
    console.log(`${id}: NO ANIMATION`)
    continue
  }
  const ts = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875]
  const cells = ts
    .map(
      (t) =>
        `<div class=c><b>t=${t}</b>${renderToStaticMarkup(<ExerciseFigure catalogId={id} label={id} time={t} className="f" />)}</div>`,
    )
    .join('')
  const html = `<!doctype html><html><head><style>
  :root{--surface:#f7f8fa;--surface-raised:#fff;--ink:#222833;--ink-muted:#666;--line:#ccd;--accent:#4f46e5;--accent-ink:#fff;--accent-soft:#e3e2fb}
  body{margin:0;background:#fff;font:14px sans-serif}h1{font-size:16px;margin:4px 8px}
  .g{display:grid;grid-template-columns:repeat(4,300px);gap:4px;padding:4px}.c{border:1px solid #ddd}.f{width:300px;height:240px;display:block}
  </style></head><body><h1>${id}</h1><div class=g>${cells}</div></body></html>`
  const file = `${out}/${id}.html`
  writeFileSync(file, html)
  execFileSync(
    'google-chrome',
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      `--screenshot=${out}/${id}.png`,
      '--window-size=1220,620',
      `file://${file}`,
    ],
    { stdio: 'ignore' },
  )
  console.log(`${out}/${id}.png`)
}
