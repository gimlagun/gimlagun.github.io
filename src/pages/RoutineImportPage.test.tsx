import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { createRoutineFromDefault, libraryRoutine } from '@/data/defaultRoutines'
import { createBlock, createExercise, createTarget } from '@/lib/blockHelpers'
import { exerciseCatalogId } from '@/lib/exerciseRef'
import { exportRoutine } from '@/lib/planExport'
import { catalogExerciseRef, loadRoutines, saveRoutines, type Routine } from '@/lib/routines'
import { saveRoutineGeneratorOptions } from '@/lib/routineGeneratorOptions'
import * as usage from '@/lib/usage'
import { LibraryRoutinePage } from './LibraryRoutinePage'
import { RoutineDetailPage } from './RoutineDetailPage'
import { RoutineImportPage } from './RoutineImportPage'
import { answerQuestion } from '@/test/question'

const block = (id: string, value: number, weightKg: number | null = null) =>
  createBlock(
    { kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 90 },
    {
      exercises: [
        createExercise({
          ref: catalogExerciseRef(id),
          targets: [createTarget({ value, weightKg })],
        }),
      ],
    },
  )

const mine: Routine = {
  id: 'mine',
  name: 'Mondays',
  description: 'Heavy',
  blocks: [block('back-squat', 5, 80), block('bench-press', 8, 60)],
  libraryRoutineId: null,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
}

/** The squats become goblet squats, and the bench stays. */
function answerWith(exercise: string): string {
  const source = exportRoutine(mine)
  return `I changed the squats.\n\`\`\`json\n${JSON.stringify({
    routineSourceVersion: 1,
    ...source,
    blocks: [
      { format: 'untilDone', rounds: 3, exercises: [{ exercise, reps: 10 }] },
      source.blocks[1],
    ],
  })}\n\`\`\``
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <RoutinesProvider>
        <PlansProvider>
          <Routes>
            <Route path="/routines/import" element={<RoutineImportPage />} />
            <Route path="/routines/:routineId" element={<RoutineDetailPage />} />
            <Route path="/library/:routineId" element={<LibraryRoutinePage />} />
          </Routes>
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

function bring(answer: string) {
  fireEvent.change(screen.getByLabelText('AI answer'), { target: { value: answer } })
  fireEvent.click(screen.getByRole('button', { name: 'Preview routine' }))
}

const catalogIds = (routine: Routine | undefined) =>
  routine?.blocks.flatMap(({ exercises }) => exercises.map(({ ref }) => exerciseCatalogId(ref)))

beforeEach(() => {
  localStorage.clear()
  saveRoutines([mine])
})

afterEach(() => vi.restoreAllMocks())

describe('RoutineImportPage', () => {
  it('opens from Customize and asks for the change before the prompt can be copied', () => {
    renderAt('/routines/mine')
    fireEvent.click(screen.getByRole('link', { name: 'Something else? Change it with AI' }))

    expect(screen.getByRole('heading', { level: 1, name: 'Change with AI' })).toBeInTheDocument()
    const copy = screen.getByRole('button', { name: 'Copy prompt' })
    expect(copy).toBeDisabled()
    expect(copy).toHaveAccessibleDescription('First, write what you want.')

    fireEvent.click(screen.getByRole('button', { name: 'Quiet and without jumps' }))
    expect(copy).toBeEnabled()
    expect(copy).not.toHaveAccessibleDescription()
    const prompt = screen.getByLabelText<HTMLTextAreaElement>('Show prompt').value
    expect(prompt).toContain('Quiet and without jumps')
    expect(prompt).toContain('"weightKg": 80')

    fireEvent.click(
      screen.getByRole('button', { name: 'Make it fit in 30 minutes with supersets' }),
    )
    expect(screen.getByLabelText('Minutes per session')).toHaveValue('30')
  })

  it('shows what changes and updates the routine', () => {
    renderAt('/routines/import?change=mine')
    bring(answerWith('goblet-squat'))

    expect(screen.getByText('Added: Goblet squat')).toBeInTheDocument()
    expect(screen.getByText('Removed: Back squat')).toBeInTheDocument()
    expect(screen.queryByText(/^Changed:/)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    const [saved, ...others] = loadRoutines()
    expect(others).toEqual([])
    expect(saved).toMatchObject({ id: 'mine', name: 'Mondays', description: 'Heavy' })
    expect(catalogIds(saved)).toEqual(['goblet-squat', 'bench-press'])
    expect(saved?.blocks[1]).toEqual(mine.blocks[1])
    expect(screen.getByRole('heading', { level: 1, name: 'Mondays' })).toBeInTheDocument()
    expect(localStorage.getItem('gimlagun:form-drafts')).toBeNull()
  })

  it('saves a new one next to the original', () => {
    renderAt('/routines/import?change=mine')
    bring(answerWith('goblet-squat'))
    fireEvent.click(screen.getByRole('button', { name: 'Save as a new routine' }))

    const routines = loadRoutines()
    expect(routines.map(({ name }) => name).sort()).toEqual(['Mondays', 'Mondays 2'])
    expect(routines.find(({ id }) => id === 'mine')).toEqual(mine)
  })

  it('only gives a new routine for one of the library', () => {
    renderAt('/library/push-day')
    fireEvent.click(screen.getByRole('link', { name: 'Change it with AI' }))

    const library = libraryRoutine('push-day')
    if (!library) throw new Error('push-day is in the library')
    const source = exportRoutine(createRoutineFromDefault(library, 'en'))
    bring(JSON.stringify({ routineSourceVersion: 1, ...source, blocks: source.blocks.slice(1) }))
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Save as a new routine' }))

    const created = loadRoutines().find(({ id }) => id !== 'mine')
    expect(created).toMatchObject({ libraryRoutineId: null, name: `${source.name} 2` })
  })

  it('brings everything back after a reload, with the changes of the review', () => {
    const first = renderAt('/routines/import?change=mine')
    fireEvent.change(screen.getByLabelText('What would you change?'), { target: { value: 'Hi' } })
    bring(answerWith('goblet-squat'))
    fireEvent.click(screen.getByRole('button', { name: 'Shorter' }))
    fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: 'Short' } })
    const drafts = localStorage.getItem('gimlagun:form-drafts')
    first.unmount()

    renderAt('/routines/import?change=mine')
    expect(screen.getByText('Picked up where you left off.')).toBeInTheDocument()
    expect(screen.getByLabelText('What would you change?')).toHaveValue('Hi')
    expect(screen.getByLabelText('Routine name')).toHaveValue('Short')
    expect(localStorage.getItem('gimlagun:form-drafts')).toBe(drafts)

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    const sets = loadRoutines()[0]?.blocks.map(({ format }) =>
      'rounds' in format ? format.rounds : 0,
    )
    expect(sets).not.toEqual([3, 3])
  })

  it('lets the user settle an exercise, and asks before that undoes their changes', () => {
    renderAt('/routines/import?change=mine')
    bring(answerWith('Mystery press'))
    fireEvent.click(screen.getByRole('button', { name: 'Shorter' }))

    const select = screen.getByLabelText('Exercise for Mystery press')
    const option = select.querySelector<HTMLOptionElement>('option:not([value="free"])')?.value
    if (!option) throw new Error('a suggestion for a press')
    fireEvent.change(select, { target: { value: option } })
    answerQuestion('Keep my changes')
    expect(select).toHaveValue('free')

    fireEvent.change(select, { target: { value: option } })
    answerQuestion('Discard changes')
    expect(select).toHaveValue(option)
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(catalogIds(loadRoutines()[0])).toEqual([option, 'bench-press'])
  })

  it('explains what is wrong, and points a plan to its own screen', async () => {
    renderAt('/routines/import?change=mine')
    bring('{"routineSourceVersion": 1, "name": "x", "blocks": [{"format": "every"}]}')
    expect(screen.getByRole('alert')).toHaveTextContent('The routine needs a fix')
    expect(screen.getByRole('alert')).toHaveTextContent('block 1, rounds: the value is not valid.')
    expect(screen.getByRole('button', { name: 'Copy the message' })).toBeInTheDocument()

    bring('{"planSourceVersion": 2, "name": "x", "days": [], "routines": []}')
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('a whole plan'))
    expect(screen.queryByRole('button', { name: 'Copy the message' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Create a plan with AI' })).toHaveAttribute(
      'href',
      '/plans/import',
    )
  })

  describe('without a routine to change', () => {
    const created = `\`\`\`json\n${JSON.stringify({
      routineSourceVersion: 1,
      name: 'Mondays',
      description: 'Short and hard',
      blocks: [
        {
          format: 'every',
          rounds: 5,
          everySeconds: 60,
          exercises: [{ exercise: 'goblet-squat', reps: 8, weightKg: 20 }],
        },
      ],
    })}\n\`\`\``

    it('asks for a new one, with the answers of the generator', () => {
      saveRoutineGeneratorOptions({
        focus: 'full-body',
        goal: 'strength',
        minutes: 45,
        experience: 'advanced',
        equipment: ['kettlebell'],
        easeOn: ['jumping'],
        seed: 1,
      })
      renderAt('/routines/import')

      expect(screen.getByRole('heading', { level: 1, name: 'Create with AI' })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Make me a routine' })).toHaveAttribute(
        'href',
        '/routines/generate',
      )
      expect(screen.getByLabelText('Minutes per session')).toHaveValue('45')
      expect(screen.getByRole('button', { name: 'Copy prompt' })).toBeDisabled()

      fireEvent.click(screen.getByRole('button', { name: 'Only EMOMs, in 20 minutes' }))
      const prompt = screen.getByLabelText<HTMLTextAreaElement>('Show prompt').value
      expect(prompt).toContain('Only EMOMs, in 20 minutes')
      expect(prompt).toContain('Session length: 20 minutes')
      expect(prompt).toContain('Experience: advanced')
      expect(prompt).toContain('Available equipment: kettlebell')
      expect(prompt).toContain('Go easy on: jumping')
    })

    it('saves and counts a new routine, also after a reload', () => {
      const count = vi.spyOn(usage, 'countEvent')
      const first = renderAt('/routines/import?create')
      fireEvent.change(screen.getByLabelText('What do you want to do?'), {
        target: { value: 'Hi' },
      })
      bring(created)
      first.unmount()

      renderAt('/routines/import?create')
      expect(screen.getByLabelText('What do you want to do?')).toHaveValue('Hi')
      expect(screen.queryByText('What changes')).not.toBeInTheDocument()
      expect(screen.getByText(/gives a weight for these.*Goblet squat/)).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Save as a new routine' }))
      const routines = loadRoutines()
      expect(routines.map(({ name }) => name).sort()).toEqual(['Mondays', 'Mondays 2'])
      expect(routines.find(({ id }) => id === 'mine')).toEqual(mine)
      expect(count.mock.calls).toEqual([['routine-imported']])
      expect(localStorage.getItem('gimlagun:form-drafts')).toBeNull()
    })

    it('does not count a changed routine', () => {
      const count = vi.spyOn(usage, 'countEvent')
      renderAt('/routines/import?change=mine')
      bring(answerWith('goblet-squat'))
      fireEvent.click(screen.getByRole('button', { name: 'Save as a new routine' }))
      expect(count).not.toHaveBeenCalled()
    })
  })

  it('says so when there is no such routine', () => {
    renderAt('/routines/import?change=gone')
    expect(screen.getByRole('link', { name: 'Back to routines' })).toBeInTheDocument()
  })
})
