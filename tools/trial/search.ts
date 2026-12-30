// Checks what search engines get: every address of the sitemap answers with its own title, description
// and canonical address. Then opens some pages in Chrome, online and offline.
//   npm run build && npm run preview -- --port 5231     (in another terminal)
//   npx vite-node tools/trial/search.ts <folder> [http://localhost:5231 or https://gimlagun.github.io]
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import process from 'node:process'
import { withChrome } from '../figures/chrome'

const site = 'https://gimlagun.github.io'
const [folder, base = 'http://localhost:5231'] = process.argv.slice(2)
if (!folder) {
  throw new Error('Usage: vite-node tools/trial/search.ts <folder> [address]')
}

const sitemap = await (await fetch(`${base}/sitemap.xml`)).text()
const paths = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url = '']) =>
  url.replace(site, ''),
)
const titles = new Set<string>()
let wrong = 0
for (const path of paths) {
  const answer = await fetch(base + path, { redirect: 'manual' })
  const html = await answer.text()
  const title = html.match(/<title>(.*)<\/title>/)?.[1] ?? ''
  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1]
  const described = /name="description"\s+content="[^"]+"/.test(html)
  if (answer.status !== 200 || titles.has(title) || canonical !== site + path || !described) {
    wrong += 1
    console.log(`WRONG ${path}: ${answer.status}, "${title}", ${canonical}`)
  }
  titles.add(title)
}
console.log(`${paths.length} addresses in the sitemap, ${wrong} wrong`)

const out = resolve(folder)
mkdirSync(out, { recursive: true })
await withChrome(out, async ({ send, open }) => {
  const evaluate = async (expression: string): Promise<unknown> => {
    const { result } = await send<{ result: { value: unknown } }>('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    })
    return result.value
  }
  const visit = async (label: string) => {
    for (const path of ['/', '/library/full-body-a', '/plans', '/about', '/history']) {
      await open(base + path)
      // Pages load their own code after the first one.
      await new Promise((done) => setTimeout(done, 1200))
      const seen = await evaluate(`[
        document.title,
        document.querySelector('link[rel="canonical"]')?.href ?? 'no canonical address',
        document.querySelector('h1')?.textContent ?? 'NO HEADING',
      ].join(' | ')`)
      console.log(`${label} ${path}: ${seen}`)
    }
  }

  // Search engines never have the service worker, which answers every address with index.html.
  await send('Network.enable')
  await send('Network.setBypassServiceWorker', { bypass: true })
  await visit('first visit')
  await send('Network.setBypassServiceWorker', { bypass: false })
  await evaluate('navigator.serviceWorker.ready.then(() => true)')
  await new Promise((done) => setTimeout(done, 3000))
  await open(`${base}/sitemap.xml`)
  console.log(`sitemap.xml with the app installed: ${await evaluate('document.contentType')}`)
  await send('Network.emulateNetworkConditions', {
    offline: true,
    latency: 0,
    downloadThroughput: 0,
    uploadThroughput: 0,
  })
  await visit('offline')
})
