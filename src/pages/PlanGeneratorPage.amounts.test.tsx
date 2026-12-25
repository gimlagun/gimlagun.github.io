import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { blockExercises } from '@/lib/blocks'
import { loadRoutines } from '@/lib/routines'
import { PlanGeneratorPage } from './PlanGeneratorPage'

function renderPage() {
  return render(
    <MemoryRouter>
      <RoutinesProvider>
        <PlansProvider>
          <PlanGeneratorPage />
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

function generate() {
  fireEvent.click(screen.getByRole('button', { name: 'Build muscle' }))
  fireEvent.click(screen.getByRole('button', { name: 'Advanced' }))
  fireEvent.click(screen.getByRole('button', { name: 'Generate plan' }))
}

/** Opens Monday and its first exercise row. */
function openFirstExercise() {
  fireEvent.click(screen.getByRole('button', { name: /^Mon/ }))
  const row = document.querySelector('article button[aria-expanded="false"]')
  if (!row) {
    throw new Error('no exercise row')
  }
  fireEvent.click(row)
}

function valueOf(label: RegExp): number {
  const button = screen.getAllByRole('button', { name: label })[0]
  return Number(button?.parentElement?.querySelector('[aria-live]')?.textContent)
}

function mondayCount(): number {
  const text = screen.getByRole('button', { name: /^Mon/ }).textContent ?? ''
  return Number(/(\d+) exercises?/.exec(text)?.[1])
}

describe('plan preview amounts', () => {
  it('changes sets and reps and saves them', () => {
    renderPage()
    generate()
    openFirstExercise()

    const sets = valueOf(/^More: (Sets|Rounds)/)
    const reps = valueOf(/^More: Reps/)
    fireEvent.click(
      screen.getAllByRole('button', { name: /^More: (Sets|Rounds)/ })[0] as HTMLElement,
    )
    fireEvent.click(
      screen.getAllByRole('button', { name: /^More: (Sets|Rounds)/ })[0] as HTMLElement,
    )
    fireEvent.click(screen.getAllByRole('button', { name: /^More: Reps/ })[0] as HTMLElement)
    expect(valueOf(/^More: (Sets|Rounds)/)).toBe(sets + 2)
    expect(valueOf(/^More: Reps/)).toBe(reps + 1)

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    expect(
      loadRoutines().some((routine) => {
        const block = routine.blocks[0]
        const amount =
          block && 'sets' in block ? block.sets : block && 'rounds' in block ? block.rounds : 0
        return amount === sets + 2 && block && blockExercises(block)[0]?.target.value === reps + 1
      }),
    ).toBe(true)
  })

  it('removes an exercise and puts it back with Undo', () => {
    renderPage()
    generate()
    openFirstExercise()
    const count = mondayCount()

    fireEvent.click(screen.getByRole('button', { name: 'Remove exercise' }))

    expect(mondayCount()).toBe(count - 1)
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent(/removed from/)
    expect(status).toHaveFocus()

    fireEvent.click(within(status).getByRole('button', { name: 'Undo' }))

    expect(mondayCount()).toBe(count)
    expect(document.body).not.toHaveFocus()
    expect(screen.queryByText(/removed from/)).not.toBeInTheDocument()
  })

  it('saves a plan without the removed exercise', () => {
    renderPage()
    generate()
    openFirstExercise()
    const count = mondayCount()
    fireEvent.click(screen.getByRole('button', { name: 'Remove exercise' }))

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    expect(
      loadRoutines().some((routine) => routine.blocks.flatMap(blockExercises).length === count - 1),
    ).toBe(true)
  })

  it('keeps the amounts after leaving and restoring', () => {
    const first = renderPage()
    generate()
    openFirstExercise()
    const sets = valueOf(/^More: (Sets|Rounds)/)
    fireEvent.click(
      screen.getAllByRole('button', { name: /^More: (Sets|Rounds)/ })[0] as HTMLElement,
    )
    first.unmount()

    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Restore' }))
    openFirstExercise()

    expect(valueOf(/^More: (Sets|Rounds)/)).toBe(sets + 1)
  })
})
