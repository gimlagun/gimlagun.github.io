// Turns the Basque voice on in Chrome at 320 and 1920 px, and lists the clips a short workout plays once
// the voice can no longer be downloaded.
//   npm run build && npm run preview -- --port 5231     (in another terminal)
//   npx vite-node tools/trial/voice.ts <folder> [http://localhost:5231]
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import process from 'node:process'
import { createBlock, createExercise } from '@/lib/blockHelpers'
import { catalogExerciseRef } from '@/lib/routines'
import { withChrome } from '../figures/chrome'

const [folder = '', base = 'http://localhost:5231'] = process.argv.slice(2)
if (!folder) throw new Error('Give a folder for the pictures')
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

const now = new Date().toISOString()
const routine = {
  id: 'trial',
  name: 'Trial',
  description: '',
  blocks: [
    createBlock(
      { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 15 },
      { id: 'b', exercises: [createExercise({ id: 'e', ref: catalogExerciseRef('push-up') })] },
    ),
  ],
  libraryRoutineId: null,
  readySeconds: null,
  createdAt: now,
  updatedAt: now,
}

/** Notes every clip as it is scheduled: seconds from now, and how long it sounds. */
const listen = `
  window.heard = []
  const play = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (at, from, length) {
    const peak = this.buffer.getChannelData(0).reduce((top, x) => Math.max(top, Math.abs(x)), 0)
    window.heard.push('+' + (at - this.context.currentTime).toFixed(2) + ' s, ' + length.toFixed(2) +
      ' s long, peak ' + peak.toFixed(2) + ', ' + this.context.state)
    return play.call(this, at, from, length)
  }`

async function run(width: number, height: number) {
  const own = join(resolve(folder), `voice-${width}`)
  mkdirSync(own, { recursive: true })
  await withChrome(own, async ({ send, open, save }) => {
    const evaluate = async <T>(expression: string): Promise<T> => {
      const { result, exceptionDetails } = await send<{
        result: { value: T }
        exceptionDetails?: { exception?: { description?: string } }
      }>('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true,
        // Audio is only unlocked by a tap of the user.
        userGesture: true,
      })
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? expression)
      return result.value
    }
    const until = (condition: string) =>
      evaluate<string>(`(async () => {
        for (let i = 0; i < 150; i += 1) {
          const found = ${condition}
          if (found) return typeof found === 'string' ? found : ''
          await new Promise((done) => setTimeout(done, 100))
        }
        throw new Error('Never: ' + ${JSON.stringify(condition)} + document.body.innerText.slice(0, 400))
      })()`)
    const tap = (text: string) =>
      until(
        `(() => { const b = [...document.querySelectorAll('button')].find((b) => /${text}/i.test(b.getAttribute('aria-label') ?? b.textContent)); b?.click(); return !!b })()`,
      )
    const report = async (label: string) => {
      const heard = await evaluate<string[]>('window.heard.splice(0)')
      const wide = await evaluate<boolean>(
        'document.documentElement.scrollWidth > document.documentElement.clientWidth',
      )
      console.log([`${width} ${label}${wide ? ' TOO WIDE' : ''}`, ...heard].join('\n   '))
      await save(join(resolve(folder), `voice-${width}-${label}.png`))
    }

    await send('Page.addScriptToEvaluateOnNewDocument', { source: listen })
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 600,
    })
    await open(base)
    await evaluate(
      `localStorage.clear();
       localStorage.setItem('gimlagun:routines', ${JSON.stringify(JSON.stringify([routine]))});
       localStorage.setItem('gimlagun:voice', 'false');
       localStorage.setItem('gimlagun:lang', '"eu"')`,
    )

    await open(`${base}/settings`)
    const hint = `[...document.querySelectorAll('label')].find((l) => l.textContent.startsWith('Ahotsa'))`
    await until(`${hint}?.textContent.includes('MB')`)
    await evaluate(`${hint}.scrollIntoView({ block: 'center' })`)
    await report('off')
    await evaluate(`${hint}.querySelector('input').click()`)
    await until('window.heard.length > 0')
    await report('on')

    await open(`${base}/about`)
    await until(`document.body.innerText.includes('CC BY')`)
    await evaluate(`document.querySelector('a[href*="creativecommons"]').scrollIntoView()`)
    await report('about')

    // From here the voice has to come from the device.
    await send('Network.enable')
    await send('Network.setBlockedURLs', { urls: ['*.pack'] })
    await open(`${base}/workout/trial`)
    await wait(500)
    await tap('^hasi')
    await until('window.heard.length > 0')
    await report('start')
    // A tap right after Start is taken for a double tap.
    await wait(1500)
    await tap('^eginda$')
    await until('window.heard.length > 0')
    await report('rest')
    await wait(4000)
    await tap('^eginda$|^saltatu|^hasi')
    await wait(1500)
    await report('after')
  })
}

const results = await Promise.allSettled([run(320, 640), run(1920, 1080)])
for (const result of results) {
  if (result.status === 'rejected') {
    console.error(result.reason)
    process.exitCode = 1
  }
}
