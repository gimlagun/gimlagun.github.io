// Asks before deleting, and takes a delete back, in Chrome at 320 and 1920 px: what jsdom cannot tell, such as where the
// focus goes, what Escape does and whether the workout goes on behind the question.
//   npm run build && npm run preview -- --port 5231     (in another terminal)
//   npx vite-node tools/trial/questions.ts <folder> <data.json> [http://localhost:5231]
// The data is an object with what the app has stored: it needs a plan, routines and finished workouts.
import { mkdirSync, readFileSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import process from 'node:process'
import { withChrome } from '../figures/chrome'

const [folder, data, base = 'http://localhost:5231'] = process.argv.slice(2)
if (!folder || !data) {
  throw new Error('Usage: vite-node tools/trial/questions.ts <folder> <data.json> [address]')
}

type Stored = { plans: { id: string }[]; routines: { id: string; name: string }[] }
const stored = JSON.parse(readFileSync(data, 'utf8')) as Stored
const plan = stored.plans[0]
const routine = stored.routines.at(-1)
if (!plan || !routine) {
  throw new Error('The data needs a plan and a routine')
}

let failed = false

async function trial(width: number, language: 'en' | 'es' | 'eu') {
  const out = join(resolve(folder as string), `${width}-${language}`)
  // The service worker of an earlier trial would show the build of that day.
  rmSync(join(out, 'chrome-profile'), { recursive: true, force: true })
  mkdirSync(out, { recursive: true })
  await withChrome(out, async ({ send, open, save }) => {
    const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))
    const evaluate = async <T>(expression: string): Promise<T> => {
      const { result } = await send<{ result: { value: T } }>('Runtime.evaluate', {
        expression,
        returnByValue: true,
      })
      return result.value
    }
    const check = (what: string, right: boolean) => {
      failed ||= !right
      console.log(`${right ? 'ok  ' : 'FAIL'} ${width} ${language}: ${what}`)
    }
    /** A real key, which the browser handles itself. */
    const key = async (name: 'Escape' | 'Enter') => {
      const code = name === 'Escape' ? 27 : 13
      const event = { key: name, code: name, windowsVirtualKeyCode: code }
      await send('Input.dispatchKeyEvent', {
        type: 'keyDown',
        ...event,
        ...(name === 'Enter' ? { text: '\r' } : {}),
      })
      await send('Input.dispatchKeyEvent', { type: 'keyUp', ...event })
      await wait(300)
    }
    const visit = async (path: string) => {
      await open(`${base}${path}`)
      for (let tries = 0; tries < 50; tries += 1) {
        await wait(100)
        if (await evaluate<boolean>(`document.querySelector('h1, [role=progressbar]') !== null`)) {
          break
        }
      }
      await wait(400)
    }
    /** Focuses and presses the button found by this script, as with the keyboard. */
    const press = async (find: string) => {
      const found = await evaluate<boolean>(
        `(() => { const button = ${find}; button?.focus(); button?.click(); return Boolean(button) })()`,
      )
      check(`finds ${find.slice(0, 60)}`, found)
      await wait(300)
    }
    const danger = `[...document.querySelectorAll('main button')].filter((b) => b.className.includes('text-danger')).at(-1)`
    const asked = () => evaluate<boolean>(`document.querySelector('dialog[open]') !== null`)
    const fits = () =>
      evaluate<boolean>(`(() => {
        const box = document.querySelector('dialog').getBoundingClientRect()
        return box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight
      })()`)

    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height: width < 600 ? 568 : 1080,
      deviceScaleFactor: 1,
      mobile: width < 600,
    })
    await open(base)
    for (const [name, value] of Object.entries({ ...stored, lang: language })) {
      const item = JSON.stringify(JSON.stringify(value))
      await evaluate(`localStorage.setItem('gimlagun:${name}', ${item})`)
    }

    await visit(`/plans/${plan?.id}`)
    await press(danger)
    check('asks, inside the screen', (await asked()) && (await fits()))
    check(
      'the safe answer has the focus',
      await evaluate(`document.activeElement === document.querySelector('dialog button')`),
    )
    await save(join(out, 'plan.png'))
    await key('Escape')
    check('Escape closes it', !(await asked()))
    check('the focus is back', await evaluate(`document.activeElement === ${danger}`))
    await press(danger)
    await key('Enter')
    check(
      'Enter keeps the plan',
      !(await asked()) && (await evaluate(`location.pathname`)) === `/plans/${plan?.id}`,
    )

    await visit('/data')
    await press(danger)
    check('the longest question fits', await fits())
    await save(join(out, 'data.png'))
    await key('Escape')

    await visit('/routines')
    const count = `JSON.parse(localStorage.getItem('gimlagun:routines')).length`
    const before = await evaluate<number>(count)
    await press(`document.querySelector('[aria-controls="routine-tools-${routine?.id}"]')`)
    await press(`document.querySelector('#routine-tools-${routine?.id} button:last-child')`)
    check('deletes at once', (await evaluate(count)) === before - 1)
    check(
      'Undo is on the screen and has the focus',
      await evaluate(`(() => {
        const button = document.activeElement
        const box = button.getBoundingClientRect()
        return button.closest('[data-bottom-bar]') !== null && box.top >= 0 && box.bottom <= innerHeight
      })()`),
    )
    await save(join(out, 'undo.png'))
    await key('Enter')
    check('Undo brings it back', (await evaluate(count)) === before)
    check(
      'the focus goes to the routine',
      (await evaluate(`document.activeElement.id`)) === `routine-${routine?.id}`,
    )

    await visit(`/workout/${routine?.id}`)
    const workoutButton = (last: boolean) =>
      `[...document.querySelectorAll('main button, #root button')].filter((b) => b.className.includes('bg-accent')).at(${last ? -1 : 0})`
    await press(workoutButton(true))
    await wait(700)
    await press(`document.querySelector('[aria-controls="full-routine"]')`)
    await press(
      `[...document.querySelectorAll('button')].filter((b) => b.className.includes('text-danger')).at(-1)`,
    )
    check('asks over the workout', (await asked()) && (await fits()))
    const text = `document.querySelector('#root').innerText`
    const first = await evaluate<string>(text)
    await wait(2200)
    check('the workout goes on behind', first !== (await evaluate<string>(text)))
    await save(join(out, 'workout.png'))
    await key('Escape')
    check(
      'and is still there',
      await evaluate(
        `localStorage.getItem('gimlagun:activeWorkout') !== null || location.pathname.startsWith('/workout')`,
      ),
    )
  })
}

await Promise.all([trial(320, 'eu'), trial(320, 'es'), trial(1920, 'en')])
process.exitCode = failed ? 1 : 0
