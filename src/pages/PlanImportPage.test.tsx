import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { createBlock, createExercise, createFormat } from '@/lib/blockHelpers'
import { exerciseCatalogId } from '@/lib/exerciseRef'
import { loadGeneratorOptions, saveGeneratorOptions } from '@/lib/planGeneratorOptions'
import { currentPlan, loadPlans, savePlans } from '@/lib/plans'
import { saveFavoriteExerciseKeys } from '@/lib/favorites'
import { catalogExerciseRef, loadRoutines, saveRoutines } from '@/lib/routines'
import { saveStarterAnswers } from '@/lib/starter'
import { updateProfile } from '@/lib/profile'
import { testPlan } from '@/test/plans'
import { PlanImportPage } from './PlanImportPage'
import { answerQuestion } from '@/test/question'

const DRAFTS = 'gimlagun:form-drafts'
const RESUMED = 'Picked up where you left off.'

const answer = JSON.stringify({
  planSourceVersion: 1,
  name: 'Home strength',
  days: [{ routine: 'Full body A' }],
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

function renderPage(path = '/plans/import') {
  return render(
    <MemoryRouter initialEntries={[path]}>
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

/** Gives the page a browser feature jsdom lacks, until the test ends. */
function stubNavigator(feature: 'clipboard' | 'share', value: unknown) {
  Object.defineProperty(navigator, feature, { configurable: true, value })
}

afterEach(() => {
  vi.restoreAllMocks()
  Reflect.deleteProperty(navigator, 'clipboard')
  Reflect.deleteProperty(navigator, 'share')
})

describe('PlanImportPage', () => {
  it('starts from the last generator answers', () => {
    saveGeneratorOptions({
      goal: 'strength',
      sport: null,
      experience: 'intermediate',
      timesPerWeek: 2,
      sessionMinutes: 30,
      equipment: ['dumbbell'],
      easeOn: ['knees', 'lower-back'],
    })
    renderPage()

    expect(
      screen.getAllByRole('button', { pressed: true }).map((button) => button.textContent),
    ).toEqual(['2', 'Intermediate', 'Knees', 'Lower back'])
    expect(screen.getByLabelText('Minutes per session')).toHaveValue('30')
    expect(screen.getByLabelText('Notes (optional)')).toHaveValue('')
    expect(screen.getByText(/Intermediate · .*knees, lower back/)).toBeInTheDocument()
    expect(screen.getByLabelText<HTMLTextAreaElement>('Show prompt').value).toContain(
      'Go easy on: knees, lower back',
    )
    expect(screen.getByText('· Dumbbell')).toBeInTheDocument()
    expect(screen.getAllByRole('checkbox', { checked: true, hidden: true })).toHaveLength(1)
  })

  it('offers requests to tap, which set the time they name', () => {
    renderPage()
    fireEvent.click(
      screen.getByRole('button', { name: 'Short sessions of 20 minutes, with variety' }),
    )

    expect(screen.getByLabelText('Goal')).toHaveValue('Short sessions of 20 minutes, with variety')
    expect(screen.getByLabelText('Minutes per session')).toHaveValue('20')
  })

  it('falls back to the first-run answers', () => {
    saveStarterAnswers({ equipment: 'home', minutes: 20 })
    renderPage()

    expect(screen.getByLabelText('Minutes per session')).toHaveValue('20')
    expect(screen.getByRole('button', { name: 'Home' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('brings everything back after a reload, review included', () => {
    const first = renderPage()
    expect(screen.queryByText(RESUMED)).not.toBeInTheDocument()
    type('Goal', 'Hyrox in May')
    preview()
    keepAsText()
    type('Plan name', 'My plan')
    first.unmount()

    renderPage()
    expect(screen.getByText(RESUMED)).toBeInTheDocument()
    expect(screen.getByLabelText('Goal')).toHaveValue('Hyrox in May')
    expect(screen.getByLabelText('AI answer')).toHaveValue(answer)
    expect(screen.getByLabelText('Exercise for Mystery press')).toHaveValue('free')
    expect(screen.getByLabelText('Plan name')).toHaveValue('My plan')

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
    expect(loadPlans()[0]).toMatchObject({ name: 'My plan' })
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

    renderPage()
    type('Goal', 'Hyrox in June')
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }))

    answerQuestion('Keep editing')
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

  it('goes from the clipboard to the review in one tap', async () => {
    stubNavigator('clipboard', { readText: () => Promise.resolve(answer) })
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Paste the answer' }))

    const heading = await screen.findByRole('heading', { name: '3. Review and save' })
    // The focus follows in an effect, which may run just after the heading appears.
    await waitFor(() => expect(heading).toHaveFocus())
  })

  it('has one main button, which moves from the prompt to its answer', async () => {
    stubNavigator('clipboard', {
      readText: () => Promise.resolve(''),
      writeText: () => Promise.resolve(),
    })
    renderPage()
    const copy = screen.getByRole('button', { name: 'Copy prompt' })
    const paste = screen.getByRole('button', { name: 'Paste the answer' })
    expect(copy).toHaveClass('bg-accent')
    expect(paste).not.toHaveClass('bg-accent')

    fireEvent.click(copy)

    await waitFor(() => expect(paste).toHaveClass('bg-accent'))
    expect(copy).not.toHaveClass('bg-accent')
  })

  it('opens the text field when the clipboard cannot be read', async () => {
    stubNavigator('clipboard', { readText: () => Promise.reject(new Error('denied')) })
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Paste the answer' }))

    expect(await screen.findByText(/could not read what you copied/)).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText('AI answer')).toHaveFocus())
  })

  it('says what to do after copying, until the prompt changes', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    stubNavigator('clipboard', { writeText })
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Copy prompt' }))

    expect(await screen.findByText(/^Copied\. Paste it in your AI/)).toBeInTheDocument()
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Workouts per week: 3'))

    type('Goal', 'Something else')
    expect(screen.queryByText(/^Copied\./)).not.toBeInTheDocument()
  })

  it('hands the prompt to another app where the browser can', async () => {
    const share = vi.fn(() => Promise.resolve())
    stubNavigator('share', share)
    renderPage()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Share with your AI' }))
    })

    expect(share).toHaveBeenCalledWith({ text: expect.stringContaining('planSourceVersion') })
    expect(screen.getByText(/^Send it in your AI/)).toBeInTheDocument()
  })

  it('adds recent training only when asked to', () => {
    saveFavoriteExerciseKeys(['pull-up'])
    renderPage()
    const prompt = () => screen.getByLabelText<HTMLTextAreaElement>('Show prompt').value
    expect(prompt()).not.toContain('Favorite exercises')

    fireEvent.click(screen.getByLabelText(/Include my recent training/))
    expect(prompt()).toContain('Favorite exercises: pull-up')
  })

  it('offers no training to include when there is none', () => {
    renderPage()
    expect(screen.queryByLabelText(/Include my recent training/)).not.toBeInTheDocument()
  })

  it('lets the user edit the plan, keeps the edits after a reload and asks the AI with them', () => {
    const first = renderPage()
    preview()
    fireEvent.click(screen.getByRole('button', { name: /^1\. / }))
    fireEvent.click(document.querySelector('article button[aria-expanded="false"]') as HTMLElement)
    const [more] = screen.getAllByRole('button', { name: /^More: Sets/ })
    if (!more) throw new Error('expected the amounts to be editable')
    fireEvent.click(more)
    first.unmount()

    renderPage()
    expect(screen.getByRole('button', { name: 'Copy the request' })).toBeDisabled()
    // The first field asks for the plan itself, in a new plan.
    type('What would you change?', 'Shorter Mondays')
    expect(screen.getByRole('button', { name: 'Copy the request' })).toBeEnabled()
    const message = screen.getByLabelText<HTMLTextAreaElement>('Show the request').value
    expect(message).toContain('Shorter Mondays')
    expect(message).toContain('"rounds": 6')

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
    expect(loadRoutines()[0]?.blocks[0]).toMatchObject({ format: { rounds: 6 } })
  })

  it('remembers the answers for the next plan', () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'About 4 times a week' }))
    preview()
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    expect(loadGeneratorOptions()?.timesPerWeek).toBe(4)
  })

  it('changes a saved plan: same routines where nothing changed, and the old plan waits', () => {
    const base = {
      description: '',
      blocks: [
        createBlock(createFormat('untilDone'), {
          exercises: [createExercise({ ref: catalogExerciseRef('deadlift') })],
        }),
      ],
      libraryRoutineId: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    }
    saveRoutines([
      { ...base, id: 'a', name: 'Day A' },
      { ...base, id: 'b', name: 'Day B', planOnly: true },
    ])
    savePlans([testPlan({ id: 'old', name: 'My week', routineIds: ['a', 'b'], timesPerWeek: 2 })])
    renderPage('/plans/import?change=old')

    expect(screen.getByRole('heading', { level: 1, name: 'Change with AI' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copy prompt' })).toBeDisabled()
    type('What would you change?', 'Lighter Tuesdays')
    const prompt = screen.getByLabelText<HTMLTextAreaElement>('Show prompt').value
    expect(prompt).toContain('Lighter Tuesdays')
    expect(prompt).toContain('Workouts per week: 2')
    expect(prompt).toContain('"name": "Day B"')

    type(
      'AI answer',
      JSON.stringify({
        planSourceVersion: 1,
        name: 'My week',
        days: [{ routine: 'Day A' }, { routine: 'Day B' }],
        routines: [
          { name: 'Day A', blocks: [{ kind: 'sets', exercise: 'plank', sets: 2, seconds: 30 }] },
        ],
      }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Preview plan' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    const [, next] = loadPlans()
    const changed = loadRoutines().find(({ name }) => name === 'Day A 2')
    expect(currentPlan(loadPlans())?.id).toBe(next?.id)
    expect(next).toMatchObject({ name: 'My week', routineIds: [changed?.id, 'b'] })
  })

  describe('the answers of a plan to change', () => {
    const lastAnswers = {
      goal: 'strength' as const,
      sport: null,
      experience: 'beginner' as const,
      timesPerWeek: 1,
      sessionMinutes: 20,
      equipment: ['bodyweight' as const],
      easeOn: ['knees' as const],
    }

    function expectAnswers(minutes: string, equipment: string, experience: string) {
      expect(screen.getByLabelText('Minutes per session')).toHaveValue(minutes)
      expect(screen.getByRole('button', { name: experience })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      expect(screen.getByText(`· ${equipment}`)).toBeInTheDocument()
    }

    it('come from a generated plan, plus newer areas to go easy on', () => {
      saveGeneratorOptions(lastAnswers)
      savePlans([
        testPlan({
          id: 'gym',
          generator: {
            options: {
              ...lastAnswers,
              experience: 'advanced',
              sessionMinutes: 60,
              equipment: ['barbell'],
              easeOn: ['shoulders'],
            },
            seed: 1,
          },
        }),
      ])
      renderPage('/plans/import?change=gym')

      expectAnswers('60', 'Barbell', 'Advanced')
      expect(screen.getByLabelText<HTMLTextAreaElement>('Show prompt').value).toContain(
        'Go easy on: shoulders, knees',
      )
    })

    it('are kept by a plan made with AI, without its goal or notes', () => {
      saveGeneratorOptions({ ...lastAnswers, sessionMinutes: 60, equipment: ['dumbbell'] })
      const first = renderPage()
      type('Goal', 'Private goal')
      type('Notes (optional)', 'Private note')
      preview()
      fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
      first.unmount()

      const [plan] = loadPlans()
      expect(plan?.answers).toEqual({
        experience: 'beginner',
        sessionMinutes: 60,
        equipment: ['dumbbell'],
        easeOn: ['knees'],
      })
      expect(JSON.stringify(plan)).not.toContain('Private')

      saveGeneratorOptions(lastAnswers)
      renderPage(`/plans/import?change=${plan?.id}`)
      expectAnswers('60', 'Dumbbell', 'Beginner')
    })
  })

  it('says so when the plan to change does not exist', () => {
    renderPage('/plans/import?change=nope')
    expect(screen.queryByLabelText('AI answer')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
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
          createBlock(createFormat('untilDone'), {
            exercises: [createExercise({ ref: catalogExerciseRef('goblet-squat') })],
          }),
        ],
        libraryRoutineId: null,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ])
    renderPage()
    preview()
    keepAsText()

    const session = screen.getByRole('button', { name: /^1\. / })
    expect(within(session).getByText('1. Full body A 2')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    const created = loadRoutines().find((routine) => routine.name === 'Full body A 2')
    expect(loadPlans()[0]?.routineIds).toEqual([created?.id])
    const first = created?.blocks[0]
    expect(first?.exercises.map(({ ref }) => exerciseCatalogId(ref))).toEqual(['deadlift'])
    expect(loadRoutines()).toHaveLength(2)
  })
})

describe('PlanImportPage profile', () => {
  it('asks for balance work in the notes, without birth year or weight', () => {
    updateProfile({ balance: true, birthYear: 1950, bodyWeightKg: 83.4 })
    renderPage()

    const notes = screen.getByRole('textbox', { name: /notes/i })
    expect(notes).toHaveValue('Balance work')
    expect(document.body).not.toHaveTextContent('1950')
    expect(document.body).not.toHaveTextContent('83.4')
  })
})
