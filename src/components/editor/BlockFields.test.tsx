import { fireEvent, render, screen } from '@testing-library/react'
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

const untilDone: Format = {
  kind: 'untilDone',
  rounds: 4,
  restBetweenExercises: 0,
  restBetweenRounds: 120,
}

/** A block with everything the form does not show set to something. */
const full = (format: Format = untilDone): Block =>
  createBlock(format, {
    id: 'b',
    exercises: [
      createExercise({
        id: 'e',
        ref: catalogExerciseRef('back-squat'),
        note: 'Pause at the bottom',
        workSeconds: 40,
        warmup: [{ value: 5, weightKg: 20 }],
        targets: [createTarget({ value: 8, weightKg: 60, rpe: 8 })],
      }),
    ],
    repeat: { times: 2, restSeconds: 30 },
    readySeconds: 12,
  })

afterEach(() => saveRoutines([]))

describe('sets on a clock with a rest on top', () => {
  it('shows both times and saves a change of the rest', () => {
    edit([full({ kind: 'every', rounds: 3, seconds: 60, per: 'round', restBetweenRounds: 60 })])

    expect(screen.getByLabelText('Time for each set (s)')).toHaveValue('60')
    const rest = screen.getByLabelText('Rest after each set (s)')
    expect(rest).toHaveValue('60')
    fireEvent.change(rest, { target: { value: '0' } })
    // The field stays while the number is being typed.
    expect(screen.getByLabelText('Rest after each set (s)')).toBeInTheDocument()
    fireEvent.change(rest, { target: { value: '45' } })
    expect(saved().format).toMatchObject({ kind: 'every', seconds: 60, restBetweenRounds: 45 })
  })

  it('asks for one time when the rest is what is left of it', () => {
    edit([full({ kind: 'every', rounds: 3, seconds: 90, per: 'round', restBetweenRounds: 0 })])

    expect(screen.getByLabelText('New set every (s)')).toHaveValue('90')
    expect(screen.queryByLabelText('Rest after each set (s)')).toBeNull()
  })
})

describe('BlockFields keeps what it does not show', () => {
  it('switches the rest to a new set every so often without losing the rounds or the exercise', () => {
    edit([full()])
    fireEvent.change(screen.getByLabelText('How to rest'), { target: { value: 'every' } })

    expect(screen.getByLabelText('Sets')).toHaveValue('4')
    expect(screen.getByLabelText('New set every (s)')).toBeInTheDocument()
    expect(screen.getByLabelText('Exercise name')).toHaveValue('Back squat')

    expect(saved()).toMatchObject({
      format: { kind: 'every', rounds: 4 },
      repeat: { times: 2, restSeconds: 30 },
      readySeconds: 12,
      exercises: [
        {
          note: 'Pause at the bottom',
          warmup: [{ value: 5, weightKg: 20 }],
          targets: [{ value: 8, weightKg: 60, rpe: 8 }],
        },
      ],
    })
  })

  it('changes the rounds and the rest, and the rest of the block stays', () => {
    edit([full()])
    fireEvent.change(screen.getByLabelText('Sets'), { target: { value: '6' } })
    fireEvent.change(screen.getByLabelText('Rest after each set (s)'), { target: { value: '45' } })

    expect(saved()).toMatchObject({
      format: { kind: 'untilDone', rounds: 6, restBetweenRounds: 45 },
      repeat: { times: 2, restSeconds: 30 },
      readySeconds: 12,
      exercises: [{ note: 'Pause at the bottom', targets: [{ value: 8, rpe: 8 }] }],
    })
  })

  it('edits a range in two fields and makes it a number only when asked', () => {
    const block = full()
    const [exercise] = block.exercises
    if (!exercise) throw new Error('no exercise')
    exercise.targets = [createTarget({ value: { min: 8, max: 12 }, weightKg: 60, rpe: 8 })]
    exercise.warmup = []
    edit([block])

    expect(screen.getByLabelText('Reps, from')).toHaveValue('8')
    expect(screen.getByLabelText('Reps, to')).toHaveValue('12')
    // The kind is in More options, which opens by itself when it is not exact.
    expect(screen.getByLabelText('Amount')).toHaveValue('range')

    fireEvent.change(screen.getByLabelText('Sets'), { target: { value: '5' } })
    fireEvent.change(screen.getByLabelText('Amount'), { target: { value: 'exact' } })

    expect(screen.getByLabelText('Reps')).toHaveValue('12')
    expect(saved()).toMatchObject({
      format: { rounds: 5 },
      exercises: [{ targets: [{ value: 12, weightKg: 60, rpe: 8 }] }],
    })
  })

  // The full block has an effort and a note, so More options is open.
  it('saves a changed range', () => {
    edit([full()])
    fireEvent.change(screen.getByLabelText('Amount'), { target: { value: 'range' } })
    fireEvent.change(screen.getByLabelText('Reps, from'), { target: { value: '6' } })
    fireEvent.change(screen.getByLabelText('Reps, to'), { target: { value: '10' } })
    expect(saved().exercises[0]?.targets[0]?.value).toEqual({ min: 6, max: 10 })
  })

  it('saves an at least amount', () => {
    edit([full()])
    fireEvent.change(screen.getByLabelText('Amount'), { target: { value: 'atLeast' } })
    fireEvent.change(screen.getByLabelText('Reps, at least'), { target: { value: '7' } })
    expect(saved().exercises[0]?.targets[0]?.value).toEqual({ min: 7, max: null })
  })

  it('saves an open amount', () => {
    edit([full()])
    fireEvent.change(screen.getByLabelText('Amount'), { target: { value: 'open' } })
    expect(screen.getByText('Max')).toBeInTheDocument()
    expect(saved().exercises[0]?.targets[0]?.value).toBeNull()
  })

  it('does not rewrite the other field of a range that is backwards while it is typed', () => {
    const block = full()
    const [exercise] = block.exercises
    if (!exercise) throw new Error('no exercise')
    exercise.targets = [createTarget({ value: { min: 6, max: 10 } })]
    edit([block])

    fireEvent.change(screen.getByLabelText('Reps, from'), { target: { value: '12' } })
    expect(screen.getByLabelText('Reps, to')).toHaveValue('10')

    fireEvent.click(screen.getByRole('button', { name: 'Save routine' }))
    expect(screen.getByText('A range cannot end below where it starts.')).toBeInTheDocument()
    expect(document.getElementById('b-e-target')).toBe(screen.getByLabelText('Reps, from'))
  })

  it('keeps a range as it is when only something else changes', () => {
    const block = full()
    const [exercise] = block.exercises
    if (!exercise) throw new Error('no exercise')
    exercise.targets = [createTarget({ value: { min: 8, max: 12 } })]
    edit([block])

    fireEvent.change(screen.getByLabelText('Sets'), { target: { value: '2' } })

    expect(saved()).toMatchObject({ exercises: [{ targets: [{ value: { min: 8, max: 12 } }] }] })
  })

  it('keeps a target per round when the rounds change', () => {
    const block = full()
    const [exercise] = block.exercises
    if (!exercise) throw new Error('no exercise')
    exercise.targets = [
      createTarget({ value: 5, weightKg: 80 }),
      createTarget({ value: 3, weightKg: 90 }),
      createTarget({ value: 1, weightKg: 100 }),
      createTarget({ value: 1, weightKg: 105 }),
    ]
    edit([block])

    fireEvent.change(screen.getByLabelText('Sets'), { target: { value: '5' } })

    const targets = saved().exercises[0]?.targets
    expect(targets).toHaveLength(5)
    expect(targets?.[4]).toMatchObject({ value: 1, weightKg: 105 })
  })

  it('edits the window of a block of sets with a clock', () => {
    edit([full({ kind: 'every', rounds: 3, seconds: 180, per: 'round', restBetweenRounds: 0 })])

    expect(screen.getByLabelText('How to rest')).toHaveValue('every')
    fireEvent.change(screen.getByLabelText('New set every (s)'), { target: { value: '150' } })

    expect(saved().format).toMatchObject({ kind: 'every', rounds: 3, seconds: 150 })
  })

  it('keeps the own work time of a station when the rounds change', () => {
    const stations = createBlock(
      { kind: 'timed', rounds: 3, workSeconds: 30, restSeconds: 10, restBetweenRounds: 60 },
      {
        id: 's',
        exercises: [
          createExercise({
            ref: customExerciseRef('Plank'),
            targets: [createTarget({ metric: 'time', value: null })],
          }),
          createExercise({ ref: customExerciseRef('Burpee'), workSeconds: 40 }),
        ],
      },
    )
    edit([stations])

    fireEvent.change(screen.getByLabelText('Rounds'), { target: { value: '4' } })

    expect(saved()).toMatchObject({
      format: { kind: 'timed', rounds: 4, workSeconds: 30 },
      exercises: [{ workSeconds: null }, { workSeconds: 40 }],
    })
  })

  it('edits the work and rest of a hold on the clock', () => {
    const hold = createBlock(
      { kind: 'timed', rounds: 3, workSeconds: 30, restSeconds: 20, restBetweenRounds: null },
      {
        id: 'h',
        exercises: [
          createExercise({
            ref: catalogExerciseRef('plank'),
            targets: [createTarget({ metric: 'time', value: null })],
          }),
        ],
      },
    )
    edit([hold])

    fireEvent.change(screen.getByLabelText('Work (s)'), { target: { value: '45' } })
    expect(saved().format).toMatchObject({ kind: 'timed', workSeconds: 45, restSeconds: 20 })
  })

  it('edits the rounds of an interval and keeps its exercise', () => {
    const interval = createBlock(
      { kind: 'timed', rounds: 8, workSeconds: 60, restSeconds: 60, restBetweenRounds: null },
      {
        id: 'i',
        exercises: [
          createExercise({
            ref: customExerciseRef('Sprints'),
            note: 'All out',
            targets: [createTarget({ metric: 'time', value: null })],
          }),
        ],
      },
    )
    edit([interval])

    fireEvent.change(screen.getByLabelText('Rounds'), { target: { value: '10' } })

    expect(saved()).toMatchObject({
      format: { kind: 'timed', rounds: 10, workSeconds: 60 },
      exercises: [{ note: 'All out' }],
    })
  })
})

describe('an interval that takes an exercise of the catalog', () => {
  it('is still measured by its clock', () => {
    edit([
      createBlock(
        { kind: 'timed', rounds: 8, workSeconds: 20, restSeconds: 10, restBetweenRounds: null },
        {
          exercises: [
            createExercise({
              ref: customExerciseRef('Repeats'),
              targets: [createTarget({ metric: 'time', value: null })],
            }),
          ],
        },
      ),
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Choose from catalog' }))
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Burpee' } })
    const [burpee] = screen.getAllByRole('button', { name: /^Burpee/ })
    if (!burpee) throw new Error('expected the catalog to list it')
    fireEvent.click(burpee)

    expect(saved().exercises[0]).toMatchObject({
      ref: { catalogId: 'burpee' },
      targets: [{ metric: 'time', value: null }],
    })
  })
})

describe('a station of a hiit that takes an exercise of the catalog', () => {
  it('stays on the clock with an open time', () => {
    const hiit = createPresetBlock('hiit')
    edit([{ ...hiit, id: 'h' }])
    const [choose] = screen.getAllByRole('button', { name: 'Choose from catalog' })
    if (!choose) throw new Error('expected a catalog button')
    fireEvent.click(choose)
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Burpee' } })
    const [burpee] = screen.getAllByRole('button', { name: /^Burpee/ })
    if (!burpee) throw new Error('expected the catalog to list it')
    fireEvent.click(burpee)

    expect(screen.getAllByLabelText('Exercise name')[0]).toHaveValue('Burpee')
    expect(screen.getAllByLabelText('Type')[0]).toHaveValue('time')
  })
})
