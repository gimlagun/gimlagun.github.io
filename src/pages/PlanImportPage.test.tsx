import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { blockExercises, createSetsBlock } from '@/lib/blocks'
import { exerciseCatalogId } from '@/lib/exerciseRef'
import { saveGeneratorOptions } from '@/lib/planGeneratorOptions'
import { localDateKey } from '@/lib/planProgress'
import { loadPlans } from '@/lib/plans'
import { catalogExerciseRef, createExercise, loadRoutines, saveRoutines } from '@/lib/routines'
import { saveStarterAnswers } from '@/lib/starter'
import { PlanImportPage } from './PlanImportPage'

const DRAFTS = 'gimlagun:form-drafts'
const RESUMED = 'Picked up where you left off.'

const answer = JSON.stringify({
  planSourceVersion: 1,
  name: 'Home strength',
  days: [{ weekday: 1, routine: 'Full body A' }],
  routines: [
    {
      name: 'Full body A',
      blocks: [
        { kind: 'sets', exercise: 'deadlift', sets: 5, reps: 5 },
        { kind: 'sets', exercise: 'Mystery press', sets: 3, reps: 8 },
      ],
    },
  ],
})

function renderPage() {
  return render(
    <MemoryRouter>
      <RoutinesProvider>
        <PlansProvider>
          <PlanImportPage />
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

function preview() {
  type('AI answer', answer)
  fireEvent.click(screen.getByRole('button', { name: 'Preview plan' }))
}

function keepAsText() {
  fireEvent.change(screen.getByLabelText('Exercise for Mystery press'), {
    target: { value: 'free' },
  })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('PlanImportPage', () => {
  it('starts from the last generator answers', () => {
    saveGeneratorOptions({
      goal: 'strength',
      sport: null,
      experience: 'intermediate',
      weekdays: [2, 4],
      sessionMinutes: 30,
      equipment: ['dumbbell'],
      easeOn: ['knees', 'lower-back'],
    })
    renderPage()

    expect(screen.getByLabelText('Experience')).toHaveValue('intermediate')
    expect(screen.getByLabelText('Days per week')).toHaveValue('2')
    expect(screen.getByLabelText('Minutes per session')).toHaveValue('30')
    expect(screen.getByLabelText('Notes (optional)')).toHaveValue('Go easy on: Knees, Lower back')
    expect(screen.getByText('· Dumbbell')).toBeInTheDocument()
    expect(screen.getAllByRole('checkbox', { checked: true, hidden: true })).toHaveLength(1)
  })

  it('falls back to the first-run answers', () => {
    saveStarterAnswers({ equipment: 'home', minutes: 20 })
    renderPage()

    expect(screen.getByLabelText('Minutes per session')).toHaveValue('20')
    expect(screen.getByText('· Home')).toBeInTheDocument()
  })

  it('brings everything back after a reload, review included', () => {
    const first = renderPage()
    expect(screen.queryByText(RESUMED)).not.toBeInTheDocument()
    type('Goal', 'Hyrox in May')
    preview()
    keepAsText()
    type('Plan name', 'My plan')
    type('Start date', '2099-01-05')
    first.unmount()

    renderPage()
    expect(screen.getByText(RESUMED)).toBeInTheDocument()
    expect(screen.getByLabelText('Goal')).toHaveValue('Hyrox in May')
    expect(screen.getByLabelText('AI answer')).toHaveValue(answer)
    expect(screen.getByLabelText('Exercise for Mystery press')).toHaveValue('free')
    expect(screen.getByLabelText('Plan name')).toHaveValue('My plan')
    expect(screen.getByLabelText('Start date')).toHaveValue('2099-01-05')

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
    expect(loadPlans()[0]).toMatchObject({ name: 'My plan', startDate: '2099-01-05' })
    expect(JSON.parse(window.localStorage.getItem(DRAFTS) ?? '{}')).toEqual({})
  })

  it('leaves no draft when nothing was changed', () => {
    renderPage().unmount()

    expect(window.localStorage.getItem(DRAFTS)).toBeNull()
  })

  it('starts over with an empty form and no draft', () => {
    const first = renderPage()
    type('Goal', 'Hyrox in May')
    first.unmount()

    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }))

    expect(screen.getByLabelText('Goal')).toHaveValue('')
    expect(screen.queryByText(RESUMED)).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
    expect(JSON.parse(window.localStorage.getItem(DRAFTS) ?? '{}')).toEqual({})

    // The new round keeps a draft of its own.
    type('Goal', 'Run 10 km')
    expect(window.localStorage.getItem(DRAFTS)).toContain('Run 10 km')
  })

  it('asks before starting over with new changes', () => {
    const first = renderPage()
    type('Goal', 'Hyrox in May')
    first.unmount()

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    renderPage()
    type('Goal', 'Hyrox in June')
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }))

    expect(confirm).toHaveBeenCalledOnce()
    expect(screen.getByLabelText('Goal')).toHaveValue('Hyrox in June')
  })

  it('moves to the review on every preview', () => {
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView')
    renderPage()
    preview()

    const heading = screen.getByRole('heading', { name: '3. Review and save' })
    expect(heading).toHaveFocus()
    expect(scroll.mock.contexts).toEqual([heading])

    fireEvent.click(screen.getByRole('button', { name: 'Preview plan' }))
    expect(scroll).toHaveBeenCalledTimes(2)
  })

  it('saves straight away, keeping an unknown exercise as written', () => {
    renderPage()
    preview()

    expect(screen.getByLabelText('Exercise for Mystery press')).toHaveValue('free')
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
    expect(loadPlans()).toHaveLength(1)
  })

  it('says what it chose when the answer gave a range', () => {
    renderPage()
    type('AI answer', answer.replace('"reps":8', '"reps":"8-10"'))
    fireEvent.click(screen.getByRole('button', { name: 'Preview plan' }))

    expect(screen.getByText('Full body A, block 2, reps: 8-10 → 8')).toBeInTheDocument()
  })

  it('explains an error in plain words and offers the message for the AI', () => {
    renderPage()
    type('AI answer', answer.replace('"sets":3', '"sets":"a few"'))
    fireEvent.click(screen.getByRole('button', { name: 'Preview plan' }))

    const alert = within(screen.getByRole('alert'))
    expect(
      alert.getByText('Full body A, block 2, sets: the value is not valid.'),
    ).toBeInTheDocument()
    expect(alert.getByRole('button', { name: 'Copy the message' })).toBeInTheDocument()
    expect(alert.queryByText(/routines\[0\]\.blocks/, { selector: 'li' })).not.toBeInTheDocument()
  })

  it('recognizes the prompt pasted instead of the answer', () => {
    renderPage()
    const prompt = screen.getByLabelText<HTMLTextAreaElement>('Show prompt').value
    type('AI answer', prompt)
    fireEvent.click(screen.getByRole('button', { name: 'Preview plan' }))

    const alert = within(screen.getByRole('alert'))
    expect(alert.getByText(/This is the prompt, not the answer/)).toBeInTheDocument()
    expect(alert.queryByRole('button', { name: 'Copy the message' })).not.toBeInTheDocument()
  })

  it('never starts a plan in the past', () => {
    renderPage()
    type('AI answer', answer.replace('"name"', '"startDate":"2024-01-08","name"'))
    fireEvent.click(screen.getByRole('button', { name: 'Preview plan' }))

    expect(screen.getByLabelText('Start date')).toHaveValue(localDateKey(new Date()))
  })

  it('closes the review when the answer changes', () => {
    renderPage()
    preview()
    type('AI answer', 'something else')

    expect(screen.queryByRole('button', { name: 'Save plan' })).not.toBeInTheDocument()
  })

  it("saves the AI's routine when the user has one with the same name", () => {
    saveRoutines([
      {
        id: 'mine',
        name: 'Full Body A',
        description: '',
        blocks: [
          createSetsBlock({
            exercise: createExercise({ ref: catalogExerciseRef('goblet-squat') }),
          }),
        ],
        libraryId: null,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ])
    renderPage()
    preview()
    keepAsText()

    const monday = screen.getByRole('button', { name: /^Mon/ })
    expect(within(monday).getByText('Full body A 2')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    const created = loadRoutines().find((routine) => routine.name === 'Full body A 2')
    expect(loadPlans()[0]?.days).toEqual([{ weekday: 1, routineId: created?.id }])
    const first = created?.blocks[0]
    expect(first && blockExercises(first).map(({ ref }) => exerciseCatalogId(ref))).toEqual([
      'deadlift',
    ])
    expect(loadRoutines()).toHaveLength(2)
  })
})
