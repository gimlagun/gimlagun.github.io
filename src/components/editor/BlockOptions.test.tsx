import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { createBlock, createExercise, createTarget } from '@/lib/blockHelpers'
import type { Block, Format } from '@/lib/blockModel'
import { createPresetBlock } from '@/lib/blockPreset'
import { catalogExerciseRef, customExerciseRef, loadRoutines, saveRoutines } from '@/lib/routines'
import { RoutineEditorPage } from '@/pages/RoutineEditorPage'

const stamp = '2026-01-01T00:00:00.000Z'

function edit(blocks: Block[]) {
  saveRoutines([
    {
      id: 'Day',
      name: 'Day',
      description: '',
      blocks,
      libraryRoutineId: null,
      createdAt: stamp,
      updatedAt: stamp,
    },
  ])
  return render(
    <MemoryRouter initialEntries={['/routines/Day/edit']}>
      <RoutinesProvider>
        <PlansProvider>
          <Routes>
            <Route path="/routines" element={<p>Routines</p>} />
            <Route path="/routines/:routineId/edit" element={<RoutineEditorPage />} />
          </Routes>
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

const saved = (): Block => {
  fireEvent.click(screen.getByRole('button', { name: 'Save routine' }))
  const block = loadRoutines()[0]?.blocks[0]
  if (!block) {
    throw new Error('Routine not saved')
  }
  return block
}

const untilDone = (rounds = 3): Format => ({
  kind: 'untilDone',
  rounds,
  restBetweenExercises: 0,
  restBetweenRounds: 90,
})

const squat = () =>
  createExercise({
    id: 'e',
    ref: catalogExerciseRef('back-squat'),
    targets: [createTarget({ value: 8, weightKg: 60 })],
  })

const sets = (format: Format = untilDone()) =>
  createBlock(format, { id: 'b', exercises: [squat()] })

/** A starting point with a name for every exercise, which a routine needs to be saved. */
const named = (block: Block): Block => ({
  ...block,
  exercises: block.exercises.map((exercise, index) => ({
    ...exercise,
    ref: customExerciseRef(`Move ${index + 1}`),
  })),
})

const change = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

afterEach(() => saveRoutines([]))

describe('the simple form of a block of sets', () => {
  it('shows the same fields as before, with the new ones behind More options', () => {
    edit([sets()])

    for (const label of ['Exercise name', 'Type', 'Reps', 'Sets', 'How to rest']) {
      expect(screen.getByLabelText(label)).toBeInTheDocument()
    }
    for (const label of [
      'Amount',
      'Target effort (RPE)',
      'Note',
      'Repeat the block (times)',
      'Different for each set',
    ]) {
      expect(screen.queryByLabelText(label)).toBeNull()
    }
    expect(screen.getByRole('button', { name: 'More options' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('offers a target for each set only to blocks that go set by set', () => {
    edit([sets()])
    fireEvent.click(screen.getByRole('button', { name: 'More options' }))
    expect(screen.getByLabelText('Different for each set')).toBeInTheDocument()
  })
})

describe('a target for each set', () => {
  it('turns on with copies, and keeps rows that are still equal', () => {
    edit([sets()])
    fireEvent.click(screen.getByRole('button', { name: 'More options' }))
    fireEvent.click(screen.getByLabelText('Different for each set'))

    expect(screen.getByLabelText('Different for each set')).toBeChecked()
    expect(screen.getAllByRole('group', { name: /^Set \d$/ })).toHaveLength(3)
    // Equal rows stay rows while the sets change.
    change('Sets', '4')
    expect(screen.getByLabelText('Different for each set')).toBeChecked()
    expect(screen.getAllByRole('group', { name: /^Set \d$/ })).toHaveLength(4)
  })

  it('saves the amount, the weight and the effort of each set, and a new set copies the last', () => {
    edit([sets()])
    fireEvent.click(screen.getByRole('button', { name: 'More options' }))
    fireEvent.click(screen.getByLabelText('Different for each set'))

    change('Set 2 · Reps', '6')
    change('Set 2 · Weight (kg)', '70')
    change('Set 3 · Reps', '4')
    change('Set 3 · Weight (kg)', '80')
    change('Set 3 · Target effort (RPE)', '9')
    change('Sets', '4')

    const block = saved()
    expect(block.format).toMatchObject({ rounds: 4 })
    expect(block.exercises[0]?.targets.map((t) => [t.value, t.weightKg, t.rpe])).toEqual([
      [8, 60, null],
      [6, 70, null],
      [4, 80, 9],
      [4, 80, 9],
    ])
  })

  it('loses the rows of the sets taken away, and goes back to one target', () => {
    const block = sets()
    const [exercise] = block.exercises
    if (!exercise) throw new Error('no exercise')
    exercise.targets = [
      createTarget({ value: 8, weightKg: 60 }),
      createTarget({ value: 6, weightKg: 70 }),
      createTarget({ value: 4, weightKg: 80 }),
    ]
    edit([block])

    // Unequal rows open the section and the checkbox by themselves.
    expect(screen.getByLabelText('Different for each set')).toBeChecked()
    expect(screen.getByLabelText('Set 3 · Weight (kg)')).toHaveValue('80')
    change('Sets', '2')
    expect(screen.queryByLabelText('Set 3 · Reps')).toBeNull()

    fireEvent.click(screen.getByLabelText('Different for each set'))
    expect(saved().exercises[0]?.targets).toEqual([
      expect.objectContaining({ value: 8, weightKg: 60 }),
    ])
  })

  it('keeps unequal rows when the editor is opened again', () => {
    edit([sets()])
    fireEvent.click(screen.getByRole('button', { name: 'More options' }))
    fireEvent.click(screen.getByLabelText('Different for each set'))
    change('Set 3 · Reps', '5')
    const block = saved()
    expect(block.exercises[0]?.targets).toHaveLength(3)
    expect(block.exercises[0]?.targets[2]).toMatchObject({ value: 5 })

    saveRoutines(loadRoutines())
    render(
      <MemoryRouter initialEntries={['/routines/Day/edit']}>
        <RoutinesProvider>
          <PlansProvider>
            <Routes>
              <Route path="/routines/:routineId/edit" element={<RoutineEditorPage />} />
            </Routes>
          </PlansProvider>
        </RoutinesProvider>
      </MemoryRouter>,
    )
    const rows = screen.getAllByRole('group', { name: /^Set \d$/ })
    expect(rows).toHaveLength(3)
    expect(within(rows[2] as HTMLElement).getByLabelText('Set 3 · Reps')).toHaveValue('5')
  })

  it('says round for a block of several exercises, and gives a hold only weight and effort', () => {
    const block = createBlock(
      { kind: 'timed', rounds: 2, workSeconds: 30, restSeconds: 10, restBetweenRounds: null },
      {
        id: 'b',
        exercises: [
          createExercise({
            id: 'p',
            ref: catalogExerciseRef('plank'),
            targets: [createTarget({ metric: 'time', value: null })],
          }),
          createExercise({ id: 'q', ref: customExerciseRef('Burpee') }),
        ],
      },
    )
    edit([block])
    const plank = screen.getAllByRole('button', { name: 'More options' })[0]
    if (!plank) throw new Error('no options')
    fireEvent.click(plank)
    fireEvent.click(screen.getAllByLabelText('Different for each round')[0] as HTMLElement)

    expect(screen.getAllByRole('group', { name: 'Round 2' })).toHaveLength(1)
    expect(screen.queryByLabelText('Round 2 · Time')).toBeNull()
    expect(screen.getByLabelText('Round 2 · Target effort (RPE)')).toBeInTheDocument()
  })

  it('is not offered to an AMRAP', () => {
    const block = createPresetBlock('amrap')
    edit([{ ...block, exercises: [squat()] }])
    fireEvent.click(screen.getByRole('button', { name: 'More options' }))
    expect(screen.queryByLabelText('Different for each set')).toBeNull()
    expect(screen.queryByLabelText('Different for each round')).toBeNull()
  })
})

describe('effort and note', () => {
  it('saves them for a block of sets, with the reps in reserve', () => {
    edit([sets()])
    fireEvent.click(screen.getByRole('button', { name: 'More options' }))
    expect(screen.getByRole('option', { name: '8 · 2 reps in reserve' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: '10 · nothing left' })).toBeInTheDocument()
    change('Target effort (RPE)', '8')
    change('Note', '3 s down')

    expect(saved().exercises[0]).toMatchObject({ note: '3 s down', targets: [{ rpe: 8 }] })
  })

  it('tells the effort in words when the work is not counted in reps', () => {
    const block = createBlock(
      { kind: 'timed', rounds: 8, workSeconds: 60, restSeconds: 60, restBetweenRounds: null },
      {
        id: 'b',
        exercises: [
          createExercise({
            id: 'e',
            ref: customExerciseRef('Sprints'),
            targets: [createTarget({ metric: 'time', value: null })],
          }),
        ],
      },
    )
    edit([block])
    fireEvent.click(screen.getByRole('button', { name: 'More options' }))
    expect(screen.getByRole('option', { name: '8 · hard' })).toBeInTheDocument()
    change('Target effort (RPE)', '9')
    change('Note', 'All out')

    expect(saved().exercises[0]).toMatchObject({ note: 'All out', targets: [{ rpe: 9 }] })
  })

  it('shows an effort below 5 and does not change it', () => {
    const block = sets()
    const [exercise] = block.exercises
    if (!exercise) throw new Error('no exercise')
    exercise.targets = [createTarget({ value: 8, rpe: 3 })]
    edit([block])

    expect(screen.getByLabelText('Target effort (RPE)')).toHaveValue('3')
    expect(saved().exercises[0]?.targets[0]?.rpe).toBe(3)
  })

  it('saves them for every exercise of a circuit', () => {
    edit([
      createBlock(untilDone(), {
        id: 'b',
        exercises: [squat(), createExercise({ id: 'f', ref: customExerciseRef('Lunge') })],
      }),
    ])
    const [first] = screen.getAllByRole('button', { name: 'More options' })
    if (!first) throw new Error('no options')
    fireEvent.click(first)
    change('Target effort (RPE)', '7')
    change('Note', 'Slow')

    expect(saved().exercises[0]).toMatchObject({ note: 'Slow', targets: [{ rpe: 7 }] })
  })

  it('sets the effort of every target of a ladder', () => {
    edit([named(createPresetBlock('ladder'))])
    fireEvent.click(screen.getAllByRole('button', { name: 'More options' })[0] as HTMLElement)
    change('Target effort (RPE)', '9')

    expect(saved().exercises[0]?.targets.map((target) => target.rpe)).toEqual([9, 9, 9])
  })

  it('saves them for an interval', () => {
    edit([named(createPresetBlock('interval'))])
    fireEvent.click(screen.getByRole('button', { name: 'More options' }))
    change('Target effort (RPE)', '8')
    change('Note', 'Even pace')

    expect(saved().exercises[0]).toMatchObject({ note: 'Even pace', targets: [{ rpe: 8 }] })
  })
})

describe('repeating the block', () => {
  it('saves how many times and the rest between repeats', () => {
    edit([sets()])
    fireEvent.click(screen.getByRole('button', { name: 'More options' }))
    expect(screen.queryByLabelText('Rest between repeats (s)')).toBeNull()
    change('Repeat the block (times)', '3')
    change('Rest between repeats (s)', '20')

    expect(saved().repeat).toEqual({ times: 3, restSeconds: 20 })
  })

  it('has one More options for a block of one exercise, and one of its own for several', () => {
    edit([sets()])
    expect(screen.getAllByRole('button', { name: 'More options' })).toHaveLength(1)
  })

  it('lets the exercises of an every block have a window each', () => {
    edit([named(createPresetBlock('emom'))])
    const options = screen.getAllByRole('button', { name: 'More options' })
    const block = options[options.length - 1]
    if (!block) throw new Error('no options')
    fireEvent.click(block)
    fireEvent.click(screen.getByLabelText('Each exercise has its own window'))

    expect(saved().format).toMatchObject({ kind: 'every', per: 'exercise' })
  })
})

describe('retyping a number does not lose what depends on it', () => {
  const pyramid = () =>
    createBlock(untilDone(), {
      id: 'b',
      exercises: [
        {
          ...squat(),
          targets: [60, 70, 80].map((weightKg) => createTarget({ value: 8, weightKg })),
        },
      ],
    })

  it('brings the targets of each set back when the number of sets is emptied and typed', () => {
    edit([pyramid()])
    change('Sets', '')
    change('Sets', '4')

    expect(saved().exercises[0]?.targets.map((target) => target.weightKg)).toEqual([60, 70, 80, 80])
  })

  it('makes the weights of a ladder the same without touching its reps', () => {
    const scheme = [21, 15, 9].map((value, round) =>
      createTarget({ value, weightKg: 40 + round * 5 }),
    )
    edit([
      createBlock(
        { kind: 'forTime', rounds: 3, capSeconds: null },
        { id: 'b', exercises: [{ ...squat(), targets: scheme }] },
      ),
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Same for every round' }))

    const { targets = [] } = saved().exercises[0] ?? {}
    expect(targets.map((target) => target.value)).toEqual([21, 15, 9])
    expect(targets.map((target) => target.weightKg)).toEqual([40, 40, 40])
  })
})
