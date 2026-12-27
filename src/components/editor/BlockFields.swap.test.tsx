import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { createCircuitBlock, createSetsBlock } from '@/lib/blocks'
import {
  catalogExerciseRef,
  createExercise,
  customExerciseRef,
  loadRoutines,
  saveRoutines,
  type RoutineBlock,
} from '@/lib/routines'
import { RoutineEditorPage } from '@/pages/RoutineEditorPage'

const stamp = '2026-01-01T00:00:00.000Z'

function store(blocks: RoutineBlock[]) {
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

function edit(blocks: RoutineBlock[]) {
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

/** The first block of the saved routine. */
function savedBlock(): RoutineBlock {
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
      createSetsBlock({
        id: 'bench',
        sets: 4,
        setDurationSeconds: 165,
        warmup: [
          { value: 8, weightKg: 20 },
          { value: 4, weightKg: 35 },
        ],
        exercise: createExercise({
          id: 'bench-ex',
          ref: catalogExerciseRef('bench-press'),
          target: { metric: 'reps', value: 8, weightKg: 50 },
        }),
      }),
    ])

    chooseFromCatalog(0, 'Push-up')
    fireEvent.click(screen.getByRole('button', { name: 'Save routine' }))

    const block = savedBlock()
    expect(block).toMatchObject({
      kind: 'sets',
      sets: 4,
      warmup: [],
      exercise: {
        ref: { source: 'catalog', catalogId: 'push-up' },
        target: { metric: 'reps', value: 8, weightKg: null },
      },
    })
  })

  it('clears the weight and warm-up weights when the swap keeps the same metric', () => {
    edit([
      createSetsBlock({
        id: 'bench',
        sets: 4,
        warmup: [{ value: 8, weightKg: 20 }],
        exercise: createExercise({
          id: 'bench-ex',
          ref: catalogExerciseRef('bench-press'),
          target: { metric: 'reps', value: 8, weightKg: 50 },
        }),
      }),
    ])

    chooseFromCatalog(0, 'Dumbbell bench press')
    fireEvent.click(screen.getByRole('button', { name: 'Save routine' }))

    const block = savedBlock()
    expect(block).toMatchObject({
      kind: 'sets',
      warmup: [{ value: 8, weightKg: null }],
      exercise: {
        ref: { source: 'catalog', catalogId: 'dumbbell-bench-press' },
        target: { metric: 'reps', value: 8, weightKg: null },
      },
    })
  })

  it('swaps only the exercise picked inside a circuit and clears its weight', () => {
    edit([
      createCircuitBlock({
        id: 'round',
        exercises: [
          createExercise({
            id: 'press',
            ref: catalogExerciseRef('bench-press'),
            target: { metric: 'reps', value: 10, weightKg: 40 },
          }),
          createExercise({
            id: 'row',
            ref: catalogExerciseRef('dumbbell-row'),
            target: { metric: 'reps', value: 12, weightKg: 16 },
          }),
        ],
      }),
    ])

    chooseFromCatalog(0, 'Push-up')
    fireEvent.click(screen.getByRole('button', { name: 'Save routine' }))

    const block = savedBlock()
    expect(block.kind).toBe('circuit')
    if (block.kind !== 'circuit') {
      return
    }
    expect(block.exercises).toMatchObject([
      { id: 'press', ref: { catalogId: 'push-up' }, target: { value: 10, weightKg: null } },
      {
        id: 'row',
        ref: { catalogId: 'dumbbell-row' },
        target: { value: 12, weightKg: 16 },
      },
    ])
  })

  it('clears the weight of a free-text exercise replaced from the catalog', () => {
    edit([
      createSetsBlock({
        id: 'mine',
        sets: 3,
        exercise: createExercise({
          id: 'mine-ex',
          ref: customExerciseRef('My lift'),
          target: { metric: 'reps', value: 6, weightKg: 30 },
        }),
      }),
    ])

    chooseFromCatalog(0, 'Push-up')
    fireEvent.click(screen.getByRole('button', { name: 'Save routine' }))

    const block = savedBlock()
    expect(block).toMatchObject({
      kind: 'sets',
      exercise: {
        ref: { source: 'catalog', catalogId: 'push-up' },
        target: { weightKg: null },
      },
    })
  })
})
