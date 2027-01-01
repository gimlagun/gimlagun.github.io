import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { clearActiveWorkout, setActiveWorkout, toRunRoutine } from '@/lib/activeWorkout'
import { createBlock, createExercise, createTarget } from '@/lib/blockHelpers'
import type { Block, Exercise, Format } from '@/lib/blockModel'
import { MAX_SETS } from '@/lib/limits'
import { setReadySeconds } from '@/lib/readySeconds'
import { loadPlans, savePlans } from '@/lib/plans'
import { catalogExerciseRef, customExerciseRef, loadRoutines, saveRoutines } from '@/lib/routines'
import { createRun, start } from '@/lib/runClock'
import { RoutineEditorPage } from './RoutineEditorPage'
import { testPlan } from '@/test/plans'
import { RoutinesPage } from './RoutinesPage'

const named = (id: string, name: string) => createExercise({ id, ref: customExerciseRef(name) })

const untilDone = (rounds = 3): Format => ({
  kind: 'untilDone',
  rounds,
  restBetweenExercises: 0,
  restBetweenRounds: 90,
})

/** The sets of one exercise. */
const setsOf = (id: string, exercise: Exercise, rounds = 3, overrides: Partial<Block> = {}) =>
  createBlock(untilDone(rounds), { id, exercises: [exercise], ...overrides })

const squat = setsOf(
  'squat',
  {
    ...named('squat-ex', 'Squat'),
    targets: [createTarget({ value: 3, weightKg: 60 })],
  },
  5,
)
const circuit = createBlock(untilDone(), {
  id: 'circuit',
  exercises: [named('swing', 'Swing'), named('burpee', 'Burpee')],
})
/** Efforts on the clock: the block that used to be an interval. */
const intervalOf = (name: string) =>
  createBlock(
    { kind: 'timed', rounds: 8, workSeconds: 20, restSeconds: 10, restBetweenRounds: null },
    {
      id: 'intervals',
      exercises: [
        createExercise({
          id: 'repeat',
          ref: customExerciseRef(name),
          targets: [createTarget({ metric: 'time', value: null })],
        }),
      ],
    },
  )
const intervals = intervalOf('Repeats')

const stamp = '2026-01-01T00:00:00.000Z'

function store(id: string, blocks: Block[]) {
  return {
    id,
    name: id,
    description: '',
    blocks,
    libraryRoutineId: null,
    createdAt: stamp,
    updatedAt: stamp,
  }
}

function open(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <RoutinesProvider>
        <PlansProvider>
          <Routes>
            <Route path="/routines" element={<RoutinesPage />} />
            <Route path="/routines/new" element={<RoutineEditorPage />} />
            <Route path="/routines/:routineId/edit" element={<RoutineEditorPage />} />
          </Routes>
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

function edit(blocks: Block[] = [squat, circuit, intervals]) {
  saveRoutines([store('Day', blocks)])
  return open('/routines/Day/edit')
}

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const click = (name: string | RegExp) => fireEvent.click(button(name))
const toggle = (id: string) => {
  const element = document.getElementById(`${id}-toggle`)
  if (!element) {
    throw new Error(`No block ${id}`)
  }
  return element
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('routine editor blocks', () => {
  it('offers warm-up sets only for exercises that take them', () => {
    const block = (id: string) => setsOf(id, createExercise({ ref: catalogExerciseRef(id) }))
    edit([block('back-squat'), block('plank')])

    fireEvent.click(toggle('back-squat'))
    click('More options')
    expect(screen.getByText('Add warm-up set')).toBeInTheDocument()

    fireEvent.click(toggle('plank'))
    expect(screen.getByLabelText('Exercise name')).toHaveValue('Plank')
    expect(screen.queryByText('Add warm-up set')).toBeNull()
  })

  it('asks about sides only for free-text exercises and follows the catalog otherwise', () => {
    const block = (id: string, perSide: boolean) =>
      setsOf(
        id,
        createExercise({ ref: catalogExerciseRef(id), sides: perSide ? 'inTurn' : 'together' }),
      )
    edit([squat, block('bench-press', true), block('bulgarian-split-squat', false)])

    fireEvent.click(toggle('squat'))
    click('More options')
    fireEvent.click(screen.getByLabelText('Per side'))
    expect(screen.getByLabelText('Reps (per side)')).toBeInTheDocument()

    fireEvent.click(toggle('bench-press'))
    click('More options')
    expect(screen.queryByLabelText('Per side')).toBeNull()
    expect(screen.queryByLabelText('Reps (per side)')).toBeNull()

    fireEvent.click(toggle('bulgarian-split-squat'))
    expect(screen.getByLabelText('Reps (per side)')).toBeInTheDocument()

    click('Save routine')
    const saved = loadRoutines().find((routine) => routine.id === 'Day')
    expect(saved?.blocks.map((item) => item.exercises[0]?.sides)).toEqual([
      'inTurn',
      'together',
      'inTurn',
    ])
  })

  it('has no More options for a catalog exercise inside a circuit', () => {
    edit([
      createBlock(untilDone(), {
        id: 'round',
        exercises: [createExercise({ id: 'press', ref: catalogExerciseRef('bench-press') })],
      }),
    ])

    // A lone block starts open.
    expect(screen.getByLabelText('Exercise name')).toHaveValue('Bench press')
    expect(document.querySelectorAll('#round-panel button[aria-expanded]')).toHaveLength(1)
    expect(screen.queryByLabelText('Per side')).toBeNull()
  })

  it('asks for the description after the blocks', () => {
    saveRoutines([store('r', [squat])])
    open('/routines/r/edit')
    const add = screen.getByRole('button', { name: 'Add block' })
    const after = (label: RegExp) =>
      add.compareDocumentPosition(screen.getByLabelText(label)) & Node.DOCUMENT_POSITION_FOLLOWING
    expect(after(/^Description/)).toBeTruthy()
    expect(after(/^Routine name/)).toBeFalsy()
  })

  it('keeps an exercise name in one line of text, and saves with Enter', () => {
    saveRoutines([store('r', [squat])])
    open('/routines/r/edit')
    const name = screen.getByLabelText('Exercise name')
    fireEvent.change(name, { target: { value: 'Front\nsquat' } })
    expect(name).toHaveValue('Front squat')
    fireEvent.keyDown(name, { key: 'Enter' })
    expect(loadRoutines()[0]?.blocks[0]?.exercises[0]?.ref.name).toBe('Front squat')
  })

  it('starts collapsed, opens one block at a time and does not make a draft', () => {
    const view = edit()
    expect(toggle('squat')).toHaveTextContent('Exercise 1 · 5 × 3 · 60 kgSquat')
    expect(toggle('circuit')).toHaveTextContent('Swing, Burpee')
    expect(screen.queryByLabelText('Exercise name')).toBeNull()

    fireEvent.click(toggle('squat'))
    expect(toggle('squat')).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByLabelText('Exercise name')).toHaveValue('Squat')

    fireEvent.click(toggle('intervals'))
    expect(toggle('squat')).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByLabelText('Exercise name')).toHaveValue('Repeats')

    view.unmount()
    open('/routines/Day/edit')
    expect(screen.queryByRole('button', { name: 'Restore' })).toBeNull()
  })

  it('opens a block from the outline', () => {
    edit()
    const outline = within(screen.getByRole('navigation', { name: 'Routine outline' }))
    fireEvent.click(outline.getByRole('button', { name: /Repeats/ }))
    expect(toggle('intervals')).toHaveAttribute('aria-expanded', 'true')
    expect(toggle('intervals')).toHaveFocus()
  })

  it('keeps rare fields under More options, open when one holds a value', () => {
    const view = edit([squat])
    expect(screen.queryByLabelText('Per side')).toBeNull()
    click('More options')
    expect(screen.getByLabelText('Per side')).toBeInTheDocument()
    view.unmount()

    edit([setsOf('squat', { ...named('squat-ex', 'Squat'), sides: 'inTurn' })])
    expect(screen.getByLabelText('Per side')).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Per side'))
    expect(screen.getByLabelText('Per side')).toBeInTheDocument()
  })

  it('opens the invalid block, focuses its field and clears the error on change', () => {
    edit([squat, circuit, intervalOf(' ')])
    click(/save routine/i)

    const field = screen.getByLabelText('Exercise name')
    expect(field).toHaveFocus()
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(field).toHaveAccessibleDescription('Every exercise needs a name.')
    expect(screen.getByRole('alert')).toHaveTextContent('Interval 3: Every exercise needs a name.')

    fireEvent.change(field, { target: { value: 'Sprints' } })
    expect(screen.queryByRole('alert')).toBeNull()
    expect(field).not.toHaveAttribute('aria-invalid')
  })

  it('points at Add block when the routine has none', () => {
    edit([squat])
    click(/remove block/i)
    click(/save routine/i)
    expect(button('Add block')).toHaveFocus()
    expect(button('Add block')).toHaveAccessibleDescription('Add at least one exercise.')
  })

  it('explains the block types and focuses the first field of the new block', () => {
    edit()
    click('Add block')
    const types = screen.getByRole('list', { name: 'Block type' })
    expect(within(types).getAllByRole('button')).toHaveLength(10)
    expect(within(types).getAllByRole('button')[0]).toHaveFocus()

    fireEvent.keyDown(types, { key: 'Escape' })
    expect(button('Add block')).toHaveFocus()

    click('Add block')
    click(/^EMOM.*every minute/)
    expect(screen.getByLabelText('Rounds')).toHaveFocus()
    expect(screen.getByLabelText('Every (s)')).toBeInTheDocument()
  })

  it('moves focus to Undo, keeps it while focused and restores the block', () => {
    vi.useFakeTimers()
    edit()
    fireEvent.click(toggle('circuit'))
    click('Remove block: Circuit 2, Swing, Burpee')
    expect(button('Undo')).toHaveFocus()

    act(() => vi.advanceTimersByTime(20_000))
    click('Undo')
    expect(toggle('circuit')).toHaveFocus()
    expect(toggle('circuit')).toHaveTextContent('Circuit 2')

    click(/^remove block/i)
    act(() => button('Undo').blur())
    act(() => vi.advanceTimersByTime(8000))
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
  })

  it('undoes removing an exercise inside a block', () => {
    edit()
    fireEvent.click(toggle('circuit'))
    click('Remove: Exercise 1, Swing')
    expect(toggle('circuit')).toHaveTextContent('Burpee')
    expect(toggle('circuit')).not.toHaveTextContent('Swing')

    // The undo survives other edits and only puts the exercise back. One exercise left is sets.
    fireEvent.change(screen.getByLabelText('Sets'), { target: { value: '7' } })
    click('Undo')
    expect(toggle('circuit')).toHaveTextContent('Rounds: 7Swing, Burpee')
    expect(screen.getAllByLabelText('Exercise name')[0]).toHaveFocus()
  })

  it('keeps focus on a usable arrow when a block reaches either end', () => {
    edit()
    click('Move up: Circuit 2, Swing, Burpee')
    expect(button('Move down: Circuit 1, Swing, Burpee')).toHaveFocus()
    click('Move down: Circuit 1, Swing, Burpee')
    expect(button('Move down: Circuit 2, Swing, Burpee')).toHaveFocus()
    click('Move down: Circuit 2, Swing, Burpee')
    expect(button('Move up: Circuit 3, Swing, Burpee')).toHaveFocus()

    click(/save routine/i)
    expect(loadRoutines()[0]?.blocks.map((block) => block.id)).toEqual([
      'squat',
      'intervals',
      'circuit',
    ])
  })
})

describe('deleting a routine', () => {
  it('offers Undo, which has the focus', () => {
    saveRoutines([store('One', [squat]), store('Two', [circuit])])
    open('/routines')

    const card = screen.getByRole('heading', { name: 'One' }).closest('li')
    if (!card) {
      throw new Error('No card')
    }
    fireEvent.click(within(card).getByRole('button', { name: /^More options/ }))
    fireEvent.click(within(card).getByRole('button', { name: 'Delete' }))

    expect(screen.queryByRole('heading', { name: 'One' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveFocus()
  })
})

describe('a routine in progress', () => {
  afterEach(() => clearActiveWorkout())

  it('says that changes apply from the next workout, and only for that routine', () => {
    const routine = store('One', [squat])
    saveRoutines([routine, store('Two', [circuit])])
    setActiveWorkout(start(createRun(toRunRoutine(routine), { readySeconds: 0 }), 1000))

    const page = open('/routines/One/edit')
    expect(screen.getByText('Changes apply from your next workout')).toBeInTheDocument()
    page.unmount()

    open('/routines/Two/edit')
    expect(screen.queryByText('Changes apply from your next workout')).toBeNull()
  })

  it('stays quiet while the workout has not started', () => {
    const routine = store('One', [squat])
    saveRoutines([routine])
    setActiveWorkout(createRun(toRunRoutine(routine), { readySeconds: 0 }))

    open('/routines/One/edit')
    expect(screen.queryByText('Changes apply from your next workout')).toBeNull()
  })
})

describe('routine editor numbers', () => {
  function openBlock(id: string) {
    if (toggle(id).getAttribute('aria-expanded') !== 'true') {
      fireEvent.click(toggle(id))
    }
  }

  function saveWith(sets: string) {
    edit([squat])
    openBlock('squat')
    fireEvent.change(screen.getByLabelText('Sets'), { target: { value: sets } })
    fireEvent.click(screen.getAllByRole('button', { name: /^save/i })[0] as HTMLElement)
    return loadRoutines()
  }

  it('saves decimal sets as a whole number that survives a reload', () => {
    const routines = saveWith('2,5')
    expect(routines).toHaveLength(1)
    expect(routines[0]?.blocks[0]).toMatchObject({ format: { rounds: 3 } })
  })

  it('does not lose the routine when Sets is typed as 1e999', () => {
    const routines = saveWith('1e999')
    expect(routines).toHaveLength(1)
    expect(routines[0]?.blocks[0]).toMatchObject({ format: { rounds: 1 } })
  })

  it('caps sets at the limit', () => {
    const routines = saveWith('1000000')
    expect(routines[0]?.blocks[0]).toMatchObject({ format: { rounds: MAX_SETS } })
  })

  it.each(['21,15,9', '21 15 9', '21-15-9'])('keeps typing the ladder steps %s', (typed) => {
    edit([
      createBlock(
        { kind: 'forTime', rounds: 2, capSeconds: null },
        {
          id: 'lad',
          exercises: [
            createExercise({
              id: 't',
              ref: customExerciseRef('Thruster'),
              targets: [createTarget({ value: 21 }), createTarget({ value: 15 })],
            }),
          ],
        },
      ),
    ])
    openBlock('lad')
    const input = screen.getByLabelText('Scheme') as HTMLInputElement
    const separator = typed.replace(/[0-9]/g, '')[0] as string
    let text = ''
    fireEvent.focus(input)
    for (const char of typed) {
      text += char
      fireEvent.change(input, { target: { value: text } })
      expect(input.value).toBe(text)
    }
    expect(separator).toBeTruthy()
    fireEvent.blur(input)
    expect(input.value).toBe('21, 15, 9')
  })
})

describe('editing a routine that plans use', () => {
  const plan = (id: string) => testPlan({ id, name: id, routineIds: ['Day'] })
  const rename = (name: string) =>
    fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: name } })
  const saveAsNew = () => screen.queryByRole('button', { name: 'Save as a new routine' })

  it('says nothing without a plan that uses it', () => {
    savePlans([{ ...plan('other'), routineIds: ['Other'] }])
    edit([squat])
    expect(screen.queryByText(/uses? this routine/)).toBeNull()
    expect(saveAsNew()).toBeNull()
  })

  it('says how many plans change, and a normal save changes the routine', () => {
    savePlans([plan('one'), { ...plan('two'), currentSince: null }])
    edit([squat])
    expect(screen.getByText(/^2 plans use this routine/)).toBeInTheDocument()

    rename('Renamed')
    // Enter in a field presses the first submit button of the form.
    const form = screen.getByLabelText('Routine name').closest('form')
    expect(form?.querySelector('[type="submit"], button:not([type])')).toBe(button('Save routine'))
    expect(saveAsNew()).toHaveAttribute('type', 'button')
    click('Save routine')

    expect(loadRoutines().map(({ id, name }) => [id, name])).toEqual([['Day', 'Renamed']])
  })

  it('saves as a new routine with a free name, leaving the original and the plan alone', () => {
    const original = store('Day', [squat])
    saveRoutines([original, store('Day 2', [squat])])
    savePlans([plan('one')])
    const view = open('/routines/Day/edit')
    expect(screen.getByText(/^1 plan uses this routine/)).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Description (optional)'), {
      target: { value: 'Shorter' },
    })
    click('Save as a new routine')

    expect(screen.getByRole('heading', { level: 1, name: 'Train' })).toBeInTheDocument()
    const [first, , created] = loadRoutines()
    expect(first).toEqual(original)
    expect(created).toMatchObject({ name: 'Day 3', description: 'Shorter', libraryRoutineId: null })
    expect(loadPlans()).toEqual([plan('one')])
    view.unmount()

    open('/routines/Day/edit')
    expect(screen.queryByRole('button', { name: 'Restore' })).toBeNull()
  })

  it('keeps a name that is free and validates like a normal save', () => {
    savePlans([plan('one')])
    edit([squat])
    rename(' ')
    click('Save as a new routine')
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0)
    expect(loadRoutines()).toHaveLength(1)

    rename('Short day')
    click('Save as a new routine')
    expect(loadRoutines().map((routine) => routine.name)).toEqual(['Day', 'Short day'])
  })
})

describe('routine editor time to get into position', () => {
  const field = () => screen.getByLabelText('Time to get into position')

  it('offers the setting as the default and saves the choice with the routine', () => {
    setReadySeconds(15)
    edit([squat])
    expect(field()).toHaveValue('')
    expect(screen.getByRole('option', { name: 'Default (15 s)' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Off' })).toBeInTheDocument()

    fireEvent.change(field(), { target: { value: '0' } })
    click(/save routine/i)
    expect(loadRoutines()[0]?.readySeconds).toBe(0)
  })

  it('shows what the routine has, and following the setting again saves null', () => {
    saveRoutines([{ ...store('Day', [squat]), readySeconds: 20 }])
    open('/routines/Day/edit')
    expect(field()).toHaveValue('20')

    fireEvent.change(field(), { target: { value: '' } })
    click(/save routine/i)
    expect(loadRoutines()[0]?.readySeconds).toBeNull()
  })

  it('is part of the unsaved changes', () => {
    edit([squat])
    const before = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(before)
    expect(before.defaultPrevented).toBe(false)

    fireEvent.change(field(), { target: { value: '5' } })
    const after = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(after)
    expect(after.defaultPrevented).toBe(true)
  })
})
