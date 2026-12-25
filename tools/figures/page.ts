// One HTML file with the moving figures, to review by eye:
// npx vite-node tools/figures/page.ts <file.html> <ids or all>
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { build } from 'vite'
import { checkExercise } from '@/lib/character/checks/catalog'
import { describeFinding } from '@/lib/character/checks/check'
import { characterScenes } from '@/lib/character/scenes'
import { readArguments, readIds, textsOf, themeCss } from './shared'

const [target, ...names] = readArguments().plain
if (!target?.endsWith('.html')) throw new Error('Say where to: page.ts <file.html> <ids or all>')
const file = resolve(target)

const items = readIds(names).map((id) => ({
  id,
  name: textsOf(id).name,
  instructions: textsOf(id).instructions,
  faults: characterScenes.has(id)
    ? checkExercise(id)
        .filter(({ accepted, todo }) => !accepted || todo)
        .map(describeFinding)
    : ['No scene file yet: this is the mannequin.'],
}))

const result = await build({
  configFile: false,
  logLevel: 'warn',
  publicDir: false,
  resolve: { alias: { '@': resolve('src') } },
  plugins: [react()],
  build: {
    write: false,
    rollupOptions: {
      input: resolve('tools/figures/viewer.tsx'),
      output: { inlineDynamicImports: true },
    },
  },
})
const outputs = Array.isArray(result) ? result : 'output' in result ? [result] : []
const script = outputs.flatMap(({ output }) => output).find((part) => part.type === 'chunk')
if (script?.type !== 'chunk') throw new Error('The page did not build')

const safe = (code: string) => code.replaceAll('</script', '<\\/script')
mkdirSync(dirname(file), { recursive: true })
writeFileSync(
  file,
  `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Exercise figures</title>
<style>${themeCss()}
body{margin:0;background:var(--surface);color:var(--ink);font:15px/1.4 system-ui,sans-serif}
header{position:sticky;top:0;z-index:1;display:flex;flex-wrap:wrap;gap:4px 18px;align-items:center;padding:10px 14px;background:var(--surface);border-bottom:1px solid var(--line)}
h1{font-size:18px;margin:0}h2{font-size:16px;margin:8px 0 2px}p,ul{margin:0;color:var(--ink-muted);font-size:13px}
main{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,290px),1fr));gap:12px;padding:14px}
article{background:var(--surface-raised);border:1px solid var(--line);border-radius:14px;padding:10px}
article div{display:flex;height:230px}svg{flex:1;min-width:0;height:100%}summary{cursor:pointer;font-size:13px;margin-top:6px}
</style><div id="root"></div>
<script type="application/json" id="items">${JSON.stringify(items).replaceAll('<', '\\u003c')}</script>
<script type="module">${safe(script.code)}</script></html>`,
)
console.log(`${file}: ${items.length} exercises`)
