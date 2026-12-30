// Runs a real workout in Chrome at 320 and 1920 px and photographs the figure at chosen seconds.
//   npm run build && npm run preview -- --port 5231     (in another terminal, with the code to try;
//     the dev server is too slow for this many browsers)
//   npx vite-node tools/trial/workout.ts <folder> [http://localhost:5231] [hold,sides]
// The last argument picks trials by their id.
// Both sizes and all the sets run at the same time, so it takes as long as the longest set.
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import process from 'node:process'
import { amountTop, createBlock, createExercise, createTarget } from '@/lib/blockHelpers'
import type { Exercise, Format } from '@/lib/blockModel'
import { exerciseName } from '@/lib/exerciseRef'
import { catalogExerciseRef, type WorkoutSession } from '@/lib/routines'
import { withChrome, type Chrome } from '../figures/chrome'

/** `howTo` opens the instructions in the workout; `details` the same exercise in its routine. */
/** `tap` presses buttons in turn, each found by the start of its name. */
type Step = {
  at: number
  do?: 'pause' | 'reload' | 'howTo' | 'details'
  tap?: string[]
  name: string
}
type Trial = {
  id: string
  format: Format
  exercise: Exercise
  /** A second exercise in the block, for a superset. */
  also?: Exercise
  /** The app speaks English unless a trial says otherwise. */
  language?: 'es' | 'eu'
  /** The same sets done yesterday in another routine, at this weight: the weights are shown before Start. */
  doneElsewhereAt?: number
  /** More blocks after the first one. The trial stays before Start and tries "Shorter today". */
  shorter?: Exercise[]
  steps: Step[]
}

const exercise = (id: string, metric: 'reps' | 'time', value: number, inTurn = false) =>
  createExercise({
    id,
    ref: catalogExerciseRef(id),
    sides: inTurn ? 'inTurn' : 'together',
    targets: [createTarget({ metric, value })],
  })
const every = (seconds: number): Format => ({
  kind: 'every',
  rounds: 2,
  seconds,
  per: 'round',
  restBetweenRounds: 0,
})

/** Seconds count from the tap on Start: the countdown takes the first 10. */
const trials: Trial[] = [
  ...(['es', 'eu'] as const).map((language): Trial => ({
    id: `next-load-${language}`,
    format: { kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 90 },
    exercise: exercise('back-squat', 'reps', 10),
    language,
    doneElsewhereAt: 40,
    steps: [],
  })),
  ...(['en', 'es', 'eu'] as const).map((language): Trial => ({
    id: `shorter-${language}`,
    format: { kind: 'untilDone', rounds: 4, restBetweenExercises: 0, restBetweenRounds: 120 },
    exercise: exercise('back-squat', 'reps', 10),
    shorter: [
      exercise('bench-press', 'reps', 10),
      exercise('seated-cable-row', 'reps', 10),
      exercise('romanian-deadlift', 'reps', 10),
      exercise('plank', 'time', 40),
    ],
    ...(language === 'en' ? {} : { language }),
    steps: [],
  })),
  {
    id: 'hold',
    format: { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 30 },
    exercise: exercise('deep-squat-hold', 'time', 20),
    steps: [
      { at: 5, name: 'countdown' },
      { at: 11, name: 'held' },
      { at: 15, do: 'reload', name: 'reloaded' },
      { at: 28, name: 'still-held' },
      { at: 34, name: 'rest' },
    ],
  },
  {
    id: 'reps',
    format: every(45),
    exercise: exercise('air-squat', 'reps', 8),
    steps: [
      { at: 11.2, name: 'squatting' },
      { at: 18, do: 'pause', name: 'paused' },
      { at: 21, name: 'still-paused' },
    ],
  },
  {
    id: 'waits',
    format: every(45),
    exercise: exercise('air-squat', 'reps', 8),
    steps: [
      { at: 28, name: 'last-squats' },
      { at: 33, name: 'done-waiting' },
      { at: 40, name: 'still-waiting' },
    ],
  },
  {
    id: 'sides',
    format: every(60),
    exercise: exercise('single-arm-dumbbell-row', 'reps', 8, true),
    steps: [
      { at: 11.2, name: 'left' },
      { at: 32.2, name: 'right' },
      { at: 53, name: 'done-waiting' },
    ],
  },
  {
    id: 'never-leaves',
    format: { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 30 },
    exercise: exercise('plank', 'time', 20),
    steps: [
      { at: 5, name: 'countdown' },
      { at: 12, name: 'held' },
      { at: 34, name: 'rest' },
    ],
  },
  {
    id: 'held-sides',
    format: { kind: 'untilDone', rounds: 1, restBetweenExercises: 0, restBetweenRounds: 30 },
    exercise: exercise('side-plank', 'time', 15, true),
    steps: [
      { at: 5, name: 'countdown' },
      { at: 12, name: 'first-side' },
      { at: 27.5, name: 'change' },
      { at: 34, name: 'second-side' },
    ],
  },
  {
    id: 'twist',
    format: { kind: 'untilDone', rounds: 1, restBetweenExercises: 0, restBetweenRounds: 30 },
    exercise: exercise('supine-twist', 'time', 15, true),
    steps: [
      { at: 5, name: 'countdown' },
      { at: 14, name: 'held' },
      { at: 22, name: 'still-held' },
      { at: 34, name: 'second-side' },
    ],
  },
  {
    id: 'greatest',
    format: { kind: 'untilDone', rounds: 1, restBetweenExercises: 0, restBetweenRounds: 30 },
    exercise: exercise('world-greatest-stretch', 'time', 15, true),
    steps: [
      { at: 5, name: 'countdown' },
      { at: 13, name: 'arm-up' },
      { at: 16.2, name: 'hands-down' },
      { at: 19, name: 'arm-up-again' },
      { at: 34, name: 'second-side' },
    ],
  },
  {
    id: 'chin',
    format: { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 30 },
    exercise: exercise('chin-over-bar-hold', 'time', 10),
    language: 'es',
    steps: [
      { at: 5, name: 'countdown' },
      { at: 14, name: 'held' },
      { at: 37, do: 'howTo', name: 'how-to' },
    ],
  },
  {
    id: 'split',
    format: { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 30 },
    exercise: exercise('split-squat-hold', 'time', 15, true),
    language: 'eu',
    steps: [
      { at: 5, name: 'countdown' },
      { at: 14, name: 'held' },
      { at: 34, name: 'second-side' },
      { at: 37, do: 'howTo', name: 'how-to' },
    ],
  },
  {
    id: 'calf',
    format: { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 30 },
    exercise: exercise('calf-raise-hold', 'time', 15),
    language: 'eu',
    steps: [
      { at: 5, name: 'countdown' },
      { at: 14, name: 'held' },
      { at: 37, do: 'howTo', name: 'how-to' },
    ],
  },
  {
    id: 'bridge',
    format: { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 30 },
    exercise: exercise('single-leg-bridge-hold', 'time', 15, true),
    language: 'es',
    steps: [
      { at: 5, name: 'countdown' },
      { at: 14, name: 'held' },
      { at: 34, name: 'second-side' },
      { at: 37, do: 'howTo', name: 'how-to' },
    ],
  },
  {
    id: 'wall',
    format: { kind: 'untilDone', rounds: 1, restBetweenExercises: 0, restBetweenRounds: 30 },
    exercise: exercise('wall-chest-stretch', 'time', 15, true),
    steps: [
      { at: 14, name: 'first-side' },
      { at: 34, name: 'second-side' },
    ],
  },
  {
    id: 'loop-sides',
    format: { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 30 },
    exercise: exercise('kettlebell-press', 'reps', 8, true),
    steps: [
      { at: 2, name: 'left' },
      { at: 4, tap: ['^done'], name: 'right' },
      { at: 6, tap: ['^done'], name: 'rest' },
    ],
  },
  {
    id: 'snap',
    format: every(45),
    exercise: exercise('snap-down', 'reps', 5),
    language: 'es',
    steps: [
      { at: 11.1, name: 'tall' },
      { at: 13, name: 'held' },
      { at: 16, do: 'howTo', name: 'how-to' },
      { at: 18, do: 'details', name: 'details' },
    ],
  },
  {
    id: 'drop',
    format: every(60),
    exercise: exercise('depth-drop', 'reps', 4),
    language: 'eu',
    steps: [
      { at: 10.6, name: 'on-the-box' },
      { at: 13, name: 'held' },
      { at: 17, name: 'climbing' },
      { at: 20, do: 'howTo', name: 'how-to' },
      { at: 22, do: 'details', name: 'details' },
    ],
  },
  {
    id: 'swing',
    format: every(45),
    exercise: exercise('kettlebell-swing', 'reps', 10),
    steps: [
      { at: 8, name: 'waiting' },
      { at: 12, name: 'swinging' },
      { at: 28, name: 'done-waiting' },
    ],
  },
  {
    id: 'odd',
    format: every(45),
    exercise: exercise('dead-bug', 'reps', 3),
    steps: [
      { at: 11.5, name: 'first-side' },
      { at: 14.5, name: 'second-side' },
      { at: 21, name: 'done-waiting' },
    ],
  },
  {
    id: 'positions',
    format: { kind: 'untilDone', rounds: 1, restBetweenExercises: 0, restBetweenRounds: 30 },
    exercise: exercise('neck-isometric', 'time', 40),
    steps: [
      { at: 14, name: 'forehead' },
      { at: 24, name: 'near-side' },
      { at: 34, name: 'back' },
      { at: 46, name: 'other-side' },
    ],
  },
  {
    id: 'band-walk',
    format: { kind: 'untilDone', rounds: 1, restBetweenExercises: 0, restBetweenRounds: 30 },
    exercise: exercise('lateral-band-walk', 'reps', 10, true),
    steps: [
      { at: 2, name: 'left' },
      { at: 4, tap: ['^done'], name: 'right' },
    ],
  },
  ...(['en', 'es', 'eu'] as const).map((language): Trial => ({
    id: `texts-${language}`,
    format: { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 30 },
    exercise: exercise('push-up', 'reps', 8),
    ...(language === 'en' ? {} : { language }),
    steps: [
      { at: 11, do: 'howTo', name: 'how-to' },
      { at: 14, do: 'details', name: 'details' },
    ],
  })),
  ...(['en', 'es', 'eu'] as const).map((language): Trial => ({
    id: `midway-${language}`,
    format: { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 60 },
    exercise: exercise('bench-press', 'reps', 8),
    ...(language === 'en' ? {} : { language }),
    steps: [
      { at: 1, name: 'working' },
      { at: 3, tap: ['^(done|hecho|eginda)$'], name: 'rest' },
      {
        at: 5,
        tap: [
          '^(show full|mostrar rutina|erakutsi errutina)',
          exerciseName(catalogExerciseRef('bench-press'), language),
          '· (more|más|gehiago)$',
        ],
        name: 'set-added',
      },
      { at: 7, tap: ['^(swap|cambiar|aldatu) '], name: 'picker' },
      {
        at: 9,
        tap: [`^${exerciseName(catalogExerciseRef('dumbbell-bench-press'), language)}`],
        name: 'swapped',
      },
      { at: 11, do: 'reload', name: 'reloaded' },
      {
        at: 13,
        tap: ['^(show full|mostrar rutina|erakutsi errutina)'],
        name: 'routine',
      },
    ],
  })),
  {
    id: 'midway-superset',
    format: every(60),
    exercise: exercise('bench-press', 'reps', 8),
    also: exercise('single-arm-dumbbell-row', 'reps', 8, true),
    steps: [
      { at: 11, tap: ['^show full', '^emom'], name: 'routine' },
      { at: 13, tap: ['^swap single'], name: 'picker' },
    ],
  },
  {
    id: 'texts-superset',
    format: every(60),
    exercise: exercise('bench-press', 'reps', 8),
    also: exercise('single-arm-dumbbell-row', 'reps', 8),
    steps: [{ at: 11, do: 'howTo', name: 'how-to' }],
  },
]
const sizes = [
  { width: 320, height: 640 },
  { width: 1920, height: 1080 },
]

const [folder = '', base = 'http://localhost:5231', only] = process.argv.slice(2)
if (!folder) throw new Error('Give a folder for the pictures')
const chosen = only ? trials.filter(({ id }) => only.split(',').includes(id)) : trials
if (chosen.length === 0) throw new Error(`No trial: ${only}`)

const wait = (ms: number) => new Promise((done) => setTimeout(done, Math.max(0, ms)))

async function evaluate<T>({ send }: Chrome, expression: string): Promise<T> {
  const { result, exceptionDetails } = await send<{
    result: { value: T }
    exceptionDetails?: { text: string }
  }>('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (exceptionDetails) throw new Error(`${exceptionDetails.text}: ${expression}`)
  return result.value
}

/** Taps the first button whose text matches, once there is one. */
const tap = (chrome: Chrome, text: string) =>
  evaluate(
    chrome,
    `(async () => {
      for (let i = 0; i < 100; i += 1) {
        const button = [...document.querySelectorAll('button')].find((item) =>
          new RegExp(${JSON.stringify(text)}, 'i').test(item.getAttribute('aria-label') ?? item.textContent))
        if (button) { button.click(); return }
        await new Promise((done) => setTimeout(done, 100))
      }
      throw new Error('No button: ${text}. At ' + location.pathname + ': ' + document.body.innerText.slice(0, 300))
    })()`,
  )

/** Waits for a button without pressing it. */
const present = (chrome: Chrome, text: string) =>
  evaluate(
    chrome,
    `(async () => {
      for (let i = 0; i < 100; i += 1) {
        if ([...document.querySelectorAll('button')].some((item) =>
          new RegExp(${JSON.stringify(text)}, 'i').test(item.textContent))) return
        await new Promise((done) => setTimeout(done, 100))
      }
      throw new Error('No button: ${text}')
    })()`,
  )

/** What can be read off the screen: the side, whether it moves in half a second, and any overflow. */
const observe = (chrome: Chrome) =>
  evaluate<string>(
    chrome,
    `(async () => {
      const figure = document.querySelector('[data-workout-stage] [data-figure]')
      const drawn = () => [...(figure?.querySelectorAll('path') ?? [])].map((p) => p.getAttribute('d')).join()
      // Several looks: a breath passes through the same pose on its way in and out.
      const looks = [drawn()]
      for (const pause of [150, 150, 200]) {
        await new Promise((done) => setTimeout(done, pause))
        looks.push(drawn())
      }
      const page = document.documentElement
      return [
        figure ? (new Set(looks).size === 1 ? 'still' : 'moving') : 'NO FIGURE',
        figure?.hasAttribute('data-flipped') ? 'mirrored' : 'as drawn',
        page.scrollWidth > page.clientWidth ? 'TOO WIDE' : 'fits',
      ].join(', ')
    })()`,
  )

function sessionsOf({ format, exercise, doneElsewhereAt }: Trial): WorkoutSession[] {
  if (doneElsewhereAt === undefined || !('rounds' in format)) return []
  const yesterday = new Date(Date.now() - 86_400_000).toISOString()
  const target = exercise.targets[0] ?? createTarget()
  return [
    {
      id: 'past',
      routineId: 'other',
      routineName: 'Other',
      startedAt: yesterday,
      finishedAt: yesterday,
      durationSeconds: 600,
      prescription: [createBlock(format, { id: 'other-block', exercises: [exercise] })],
      items: Array.from({ length: format.rounds }, (_, index) => ({
        blockId: 'other-block',
        exerciseName: exerciseName(exercise.ref, 'en'),
        catalogId: exercise.ref.source === 'catalog' ? exercise.ref.catalogId : null,
        roundIndex: index,
        setIndex: index,
        side: null,
        target,
        actual: {
          value: amountTop(target.value),
          weightKg: doneElsewhereAt,
          rpe: null,
          durationSeconds: null,
        },
        completedAt: yesterday,
        confirmed: true,
      })),
      notes: '',
    },
  ]
}

async function run(trial: Trial, size: (typeof sizes)[number]) {
  const name = `${trial.id}-${size.width}`
  const own = join(resolve(folder), name)
  mkdirSync(own, { recursive: true })
  await withChrome(own, async (chrome) => {
    const { send, open, save } = chrome
    await send('Emulation.setDeviceMetricsOverride', {
      ...size,
      // The smallest phone: what there is before Start has to be in sight there.
      ...(trial.shorter && size.width < 600 ? { height: 568 } : {}),
      deviceScaleFactor: 1,
      mobile: size.width < 600,
    })
    const now = new Date().toISOString()
    const routine = {
      id: 'trial',
      name: 'Trial',
      description: '',
      blocks: [
        createBlock(trial.format, {
          id: 'b',
          exercises: [trial.exercise, ...(trial.also ? [trial.also] : [])],
        }),
        ...(trial.shorter ?? []).map((item) =>
          createBlock(trial.format, { id: `b-${item.id}`, exercises: [item] }),
        ),
      ],
      libraryRoutineId: null,
      readySeconds: null,
      createdAt: now,
      updatedAt: now,
    }
    await open(base)
    await evaluate(
      chrome,
      // The folder may hold the browser of an earlier trial, with its workout still going.
      `localStorage.clear();
       localStorage.setItem('gimlagun:routines', ${JSON.stringify(JSON.stringify([routine]))});
       localStorage.setItem('gimlagun:sessions', ${JSON.stringify(JSON.stringify(sessionsOf(trial)))});
       localStorage.setItem('gimlagun:lang', '${JSON.stringify(trial.language ?? 'en')}')`,
    )
    await open(`${base}/workout/trial`)
    if (trial.doneElsewhereAt !== undefined) {
      await tap(chrome, '^(weights for today|pesos|gaurko)')
      await wait(500)
      await save(join(resolve(folder), `${name}-weights.png`))
      console.log(`${name} weights: ${await observe(chrome)}`)
      return
    }
    if (trial.shorter) {
      const shot = async (label: string) => {
        await wait(500)
        await save(join(resolve(folder), `${name}-${label}.png`))
        console.log(`${name} ${label}: ${await observe(chrome)}`)
      }
      await present(chrome, '^(shorter today|más corto hoy|laburragoa gaur)')
      await shot('whole')
      await tap(chrome, '^(shorter today|más corto hoy|laburragoa gaur)')
      await shot('shorter')
      await tap(chrome, '^(even shorter|aún más corto|are laburragoa)')
      await shot('even-shorter')
      return
    }
    await tap(chrome, '^(start|iniciar|empezar|hasi)')
    const started = Date.now()
    for (const step of trial.steps) {
      await wait(started + step.at * 1000 - Date.now())
      if (step.do === 'pause') await tap(chrome, '^pause')
      for (const name of step.tap ?? []) {
        await tap(chrome, name)
        await wait(300)
      }
      if (step.do === 'reload') {
        await open(`${base}/workout/trial`)
        await wait(1000)
      }
      if (step.do === 'howTo') await tap(chrome, '^(how to do it|cómo se hace|nola egin)')
      if (step.do === 'details') {
        await open(`${base}/routines/trial`)
        const ref = trial.exercise.ref
        await tap(chrome, exerciseName(ref, trial.language ?? 'en'))
        // The panel opens with a transition, and the text is below the figure.
        await wait(500)
        await evaluate(chrome, `document.querySelector('ol')?.scrollIntoView({ block: 'center' })`)
      }
      await save(join(resolve(folder), `${name}-${step.at}-${step.name}.png`))
      console.log(`${name} ${step.at}s ${step.name}: ${await observe(chrome)}`)
    }
  })
}

// Every browser gets to close, also when one of them fails.
const results = await Promise.allSettled(
  chosen.flatMap((trial) => sizes.map((size) => run(trial, size))),
)
for (const result of results) {
  if (result.status === 'rejected') {
    console.error(result.reason)
    process.exitCode = 1
  }
}
