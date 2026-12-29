import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { createBlock, createExercise, createTarget } from '@/lib/blockHelpers'
import type { Block, Format } from '@/lib/blockModel'
import { catalogExerciseRef, customExerciseRef, loadRoutines, saveRoutines } from '@/lib/routines'
import { RoutineEditorPage } from '@/pages/RoutineEditorPage'

const stamp = '2026-01-01T00:00:00.000Z'

function store(blocks: Block[]) {
  return {
    id: 'Day',
    name: 'Day',
    description: '',
    blocks,
    libraryRoutineId: null,
    createdAt: stamp,
    updatedAt: stamp,
  }
}

function edit(blocks: Block[]) {
  saveRoutines([store(blocks)])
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

/** Picks a catalog exercise in the picker opened from the given "Choose from catalog" button. */
function chooseFromCatalog(index: number, name: string) {
  const buttons = screen.getAllByRole('button', { name: 'Choose from catalog' })
  const button = buttons[index]
  if (!button) {
    throw new Error(`No catalog button ${index}`)
  }
  fireEvent.click(button)
  const dialog = screen.getByRole('dialog')
  fireEvent.click(within(dialog).getByRole('button', { name: new RegExp(`^${name}`) }))
}

const untilDone = (rounds: number): Format => ({
  kind: 'untilDone',
  rounds,
  restBetweenExercises: 0,
  restBetweenRounds: 90,
})

/** The first block of the saved routine. */
function savedBlock(): Block {
  const routine = loadRoutines().find((item) => item.id === 'Day')
  const block = routine?.blocks[0]
  if (!block) {
    throw new Error('Routine not saved')
  }
  return block
}

afterEach(() => {
  saveRoutines([])
})

describe('routine editor: choosing a catalog exercise swaps it', () => {
  it('clears the weight and warm-up weights of a barbell lift swapped for a push-up', () => {
    edit([
      createBlock(
        { kind: 'every', rounds: 4, seconds: 165, per: 'round', restBetweenRounds: 0 },
        {
          id: 'bench',
          exercises: [
            createExercise({
              id: 'bench-ex',
              ref: catalogExerciseRef('bench-press'),
              targets: [createTarget({ value: 8, weightKg: 50 })],
              warmup: [
                { value: 8, weightKg: 20 },
                { value: 4, weightKg: 35 },
              ],
            }),
          ],
        },
      ),
    ])

    chooseFromCatalog(0, 'Push-up')
    fireEvent.click(screen.getByRole('button', { name: 'Save routine' }))

    expect(savedBlock()).toMatchObject({
      format: { kind: 'every', rounds: 4, seconds: 165 },
      exercises: [
        {
          ref: { source: 'catalog', catalogId: 'push-up' },
          warmup: [],
          targets: [{ metric: 'reps', value: 8, weightKg: null }],
        },
      ],
    })
  })

  it('clears the weight and warm-up weights when the swap keeps the same metric', () => {
    edit([
      createBlock(untilDone(4), {
        id: 'bench',
        exercises: [
          createExercise({
            id: 'bench-ex',
            ref: catalogExerciseRef('bench-press'),
            targets: [createTarget({ value: 8, weightKg: 50 })],
            warmup: [{ value: 8, weightKg: 20 }],
          }),
        ],
      }),
    ])

    chooseFromCatalog(0, 'Dumbbell bench press')
    fireEvent.click(screen.getByRole('button', { name: 'Save routine' }))

    expect(savedBlock()).toMatchObject({
      exercises: [
        {
          ref: { source: 'catalog', catalogId: 'dumbbell-bench-press' },
          warmup: [{ value: 8, weightKg: null }],
          targets: [{ metric: 'reps', value: 8, weightKg: null }],
        },
      ],
    })
  })

  it('swaps only the exercise picked inside a circuit and clears its weight', () => {
    edit([
      createBlock(untilDone(3), {
        id: 'round',
        exercises: [
          createExercise({
            id: 'press',
            ref: catalogExerciseRef('bench-press'),
            targets: [createTarget({ value: 10, weightKg: 40 })],
          }),
          createExercise({
            id: 'row',
            ref: catalogExerciseRef('dumbbell-row'),
            targets: [createTarget({ value: 12, weightKg: 16 })],
          }),
        ],
      }),
    ])

    chooseFromCatalog(0, 'Push-up')
    fireEvent.click(screen.getByRole('button', { name: 'Save routine' }))

    expect(savedBlock().exercises).toMatchObject([
      { id: 'press', ref: { catalogId: 'push-up' }, targets: [{ value: 10, weightKg: null }] },
      { id: 'row', ref: { catalogId: 'dumbbell-row' }, targets: [{ value: 12, weightKg: 16 }] },
    ])
  })

  it('clears the weight of a free-text exercise replaced from the catalog', () => {
    edit([
      createBlock(untilDone(3), {
        id: 'mine',
        exercises: [
          createExercise({
            id: 'mine-ex',
            ref: customExerciseRef('My lift'),
            targets: [createTarget({ value: 6, weightKg: 30 })],
          }),
        ],
      }),
    ])

    chooseFromCatalog(0, 'Push-up')
    fireEvent.click(screen.getByRole('button', { name: 'Save routine' }))

    expect(savedBlock()).toMatchObject({
      exercises: [
        { ref: { source: 'catalog', catalogId: 'push-up' }, targets: [{ weightKg: null }] },
      ],
    })
  })
})
