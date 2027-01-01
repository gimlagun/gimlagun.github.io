import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { equipmentIds } from '@/data/exercises'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { exerciseCatalogId } from '@/lib/exerciseRef'
import { currentPlan, loadPlans, savePlans } from '@/lib/plans'
import { loadRoutines } from '@/lib/routines'
import { loadGeneratorOptions, saveGeneratorOptions } from '@/lib/planGeneratorOptions'
import { loadProfile, updateProfile } from '@/lib/profile'
import { saveStarterAnswers } from '@/lib/starter'
import { swapExerciseNumber } from '@/test/swapHelpers'
import { testPlan } from '@/test/plans'
import { PlanGeneratorPage } from './PlanGeneratorPage'
import { answerQuestion } from '@/test/question'

function renderPage(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <RoutinesProvider>
        <PlansProvider>
          <PlanGeneratorPage />
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

function catalogIdsInRoutines(): string[] {
  return loadRoutines().flatMap((routine) =>
    routine.blocks.flatMap((block) =>
      block.exercises.flatMap((exercise) => {
        const id = exerciseCatalogId(exercise.ref)
        return id ? [id] : []
      }),
    ),
  )
}

/** Answers that no ready-made plan fits, so the generator builds routines. */
function chooseGeneratedAnswers() {
  fireEvent.click(screen.getByRole('button', { name: 'Build muscle' }))
  fireEvent.click(screen.getByRole('button', { name: 'Advanced' }))
}

function generatedPlan() {
  return testPlan({
    id: 'plan-refresh',
    name: 'Old strength plan',
    generator: {
      options: {
        goal: 'strength',
        sport: null,
        experience: 'intermediate',
        timesPerWeek: 3,
        sessionMinutes: 60,
        equipment: [...equipmentIds],
        easeOn: [],
      },
      seed: 42,
    },
  })
}

describe('PlanGeneratorPage', () => {
  it('starts from the answers given on the home', () => {
    saveStarterAnswers({ equipment: 'none', minutes: 20 })
    renderPage()

    expect(screen.getByRole('button', { name: '20 min' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'None' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('keeps the usual defaults without home answers', () => {
    renderPage()

    expect(screen.getByRole('button', { name: '45 min' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Full gym' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('links to the other ways to create a plan, but not when refreshing', () => {
    const { unmount } = renderPage()

    expect(screen.getByRole('heading', { name: 'Other ways to create a plan' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Ready-made/ })).toHaveAttribute(
      'href',
      '/plans#ready-made-plans',
    )
    expect(screen.getByRole('link', { name: /Create with AI/ })).toHaveAttribute(
      'href',
      '/plans/import',
    )
    expect(screen.getByRole('link', { name: /Build manually/ })).toHaveAttribute(
      'href',
      '/plans/new/manual',
    )
    unmount()

    savePlans([generatedPlan()])
    renderPage('/plans/generate?refresh=plan-refresh')
    expect(screen.queryByText('Other ways to create a plan')).not.toBeInTheDocument()
  })

  it('turns the questions into a preview and saves the plan and its routines', () => {
    renderPage()
    chooseGeneratedAnswers()

    fireEvent.click(screen.getByRole('button', { name: 'Generate plan' }))

    expect(screen.getByRole('heading', { level: 1, name: 'Your plan' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Weekly sets per muscle' })).toBeInTheDocument()
    expect(
      screen.getByRole('complementary', { name: 'General guidance, not professional advice' }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    expect(loadPlans()).toHaveLength(1)
    expect(loadRoutines().length).toBeGreaterThan(0)
    expect(loadPlans()[0]).toMatchObject({ timesPerWeek: 3 })
    expect(loadPlans()[0]?.routineIds).toHaveLength(3)
  })

  it('refreshes a generated plan and lets the old one wait on save', () => {
    savePlans([generatedPlan()])
    renderPage('/plans/generate?refresh=plan-refresh')

    expect(screen.getByRole('heading', { level: 1, name: 'Your plan' })).toBeInTheDocument()
    expect(screen.getByText(/A new version of Old strength plan/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    const plans = loadPlans()
    expect(plans).toHaveLength(2)
    expect(currentPlan(plans)?.id).not.toBe('plan-refresh')
  })

  it('swaps an exercise and saves the alternative', () => {
    renderPage()
    chooseGeneratedAnswers()
    fireEvent.click(screen.getByRole('button', { name: 'Generate plan' }))

    fireEvent.click(screen.getByRole('button', { name: /^1\. / }))

    const alternative = swapExerciseNumber()

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    expect(catalogIdsInRoutines()).toContain(alternative)
  })

  it('refreshes with the times a week the plan has now', () => {
    savePlans([{ ...generatedPlan(), timesPerWeek: 2 }])
    renderPage('/plans/generate?refresh=plan-refresh')
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    const refreshed = loadPlans().find((entry) => entry.id !== 'plan-refresh')
    expect(refreshed?.timesPerWeek).toBe(2)
    expect(refreshed?.generator?.options.timesPerWeek).toBe(2)
  })

  it('scrolls to the top when moving between the questions and the preview', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    renderPage()
    expect(scrollTo).not.toHaveBeenCalled()

    chooseGeneratedAnswers()
    fireEvent.click(screen.getByRole('button', { name: 'Generate plan' }))
    expect(scrollTo).toHaveBeenCalledTimes(1)
    expect(scrollTo).toHaveBeenCalledWith(0, 0)
    expect(screen.getByRole('heading', { level: 1, name: 'Your plan' })).toHaveFocus()

    fireEvent.click(screen.getByRole('button', { name: /^1\. / }))
    swapExerciseNumber()
    expect(scrollTo).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Change answers' }))
    answerQuestion('Discard changes')
    expect(scrollTo).toHaveBeenCalledTimes(2)
  })
})

describe('PlanGeneratorPage profile', () => {
  const pressed = (name: string) =>
    screen.getByRole('button', { name }).getAttribute('aria-pressed') === 'true'

  it('starts from the profile over the remembered answers', () => {
    saveGeneratorOptions({ ...generatedPlan().generator!.options, experience: 'beginner' })
    updateProfile({
      experience: 'advanced',
      equipment: ['bodyweight', 'wall', 'stairs'],
      easeOn: ['knees'],
    })
    renderPage()

    expect(pressed('Advanced')).toBe(true)
    expect(pressed('None')).toBe(true)
    expect(pressed('Knees')).toBe(true)
  })

  it('starts from the only sport of the profile, and from none when there are several', () => {
    updateProfile({ sports: ['tennis'] })
    const { unmount } = renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Support a sport' }))
    expect(screen.getByRole('combobox', { name: 'Sport' })).toHaveValue('tennis')
    unmount()

    updateProfile({ sports: ['tennis', 'skiing'] })
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Support a sport' }))
    expect(screen.getByRole('combobox', { name: 'Sport' })).toHaveValue('')
  })

  it('does not write the profile, and hides the line when the answers differ', () => {
    updateProfile({ experience: 'advanced' })
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Build muscle' }))
    fireEvent.click(screen.getByRole('button', { name: 'Beginner' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate plan' }))

    expect(loadGeneratorOptions()?.experience).toBe('beginner')
    expect(loadProfile()?.experience).toBe('advanced')
    expect(screen.queryByText(/^For you:/)).not.toBeInTheDocument()
  })

  it('folds what the profile answers, and asks the rest', () => {
    const inFold = (name: string) =>
      screen.getByRole('button', { name }).closest('details') !== null
    const { unmount } = renderPage()
    expect(screen.queryByText('About you')).not.toBeInTheDocument()
    expect(inFold('Advanced')).toBe(false)
    unmount()

    updateProfile({ experience: 'advanced', easeOn: ['knees'] })
    renderPage()
    expect(screen.getByText('About you').closest('summary')).toHaveTextContent(
      'Advanced · go easy on: knees',
    )
    expect(inFold('Advanced')).toBe(true)
    expect(inFold('Knees')).toBe(true)
    expect(inFold('Full gym')).toBe(false)
    expect(inFold('By age')).toBe(false)
  })

  it('says when the plan follows the profile', () => {
    updateProfile({ experience: 'advanced' })
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Generate plan' }))

    expect(screen.getByText(/^For you:/)).toHaveTextContent('For you: Advanced')
  })
})

describe('PlanGeneratorPage balance work', () => {
  it('starts from the profile without writing it', () => {
    updateProfile({ balance: true })
    renderPage()
    expect(screen.getByRole('button', { name: 'Always' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Never' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate plan' }))
    expect(loadProfile()?.balance).toBe(true)
    expect(screen.queryByText(/^For you:/)).not.toBeInTheDocument()
  })

  it('asks about cardio elsewhere only where it counts, starting from the profile', () => {
    updateProfile({ otherCardio: 'plenty' })
    renderPage()
    const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

    expect(screen.getByRole('button', { name: 'Plenty' })).toHaveAttribute('aria-pressed', 'true')
    press('Build muscle')
    expect(screen.queryByRole('button', { name: 'Plenty' })).not.toBeInTheDocument()
    press('General fitness')
    press('20 min')
    expect(screen.queryByRole('button', { name: 'Plenty' })).not.toBeInTheDocument()

    press('45 min')
    press('Little or none')
    press('Generate plan')
    expect(loadGeneratorOptions()?.otherCardio).toBe('little')
    expect(loadProfile()?.otherCardio).toBe('plenty')

    press('Save plan')
    expect(loadPlans()[0]?.description).toMatch(/^Strength and cardio/)
    expect(loadPlans()[0]?.generator?.options.otherCardio).toBe('little')
  })
})
