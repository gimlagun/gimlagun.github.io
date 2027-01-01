import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { alternativeExercises, exerciseCatalogById } from '@/data/exercises'
import { equipmentPresets } from '@/data/planTemplates'
import { createBlock, createExercise, createTarget } from '@/lib/blockHelpers'
import type { Block } from '@/lib/blockModel'
import type { GeneratorOptions } from '@/lib/planGenerator'
import { catalogExerciseRef } from '@/lib/routines'
import { TailorBlocks } from './TailorBlocks'

function Controlled({
  initial,
  preferences,
}: {
  initial: Block[]
  preferences?: GeneratorOptions
}) {
  const [blocks, setBlocks] = useState(initial)
  return <TailorBlocks name="Mine" blocks={blocks} onChange={setBlocks} preferences={preferences} />
}

function renderBench(sets: number, reps: number, preferences?: GeneratorOptions) {
  const block = createBlock(
    { kind: 'untilDone', rounds: sets, restBetweenExercises: 0, restBetweenRounds: 90 },
    {
      exercises: [
        createExercise({
          ref: catalogExerciseRef('bench-press', 'My bench'),
          targets: [createTarget({ metric: 'reps', value: reps, weightKg: 60 })],
        }),
      ],
    },
  )
  render(
    <RoutinesProvider>
      <PlansProvider>
        <Controlled initial={[block]} preferences={preferences} />
      </PlansProvider>
    </RoutinesProvider>,
    { wrapper: MemoryRouter },
  )
}

const line = () => screen.getByRole('status')
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

describe('TailorBlocks', () => {
  it('says what a press changed, takes focus and undoes it', () => {
    renderBench(3, 10)

    press('Harder')

    expect(line()).toHaveTextContent('Harder: one more set of My bench.')
    expect(line()).toHaveFocus()

    press('Undo')

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    press('Harder')
    expect(line()).toHaveTextContent('Harder: one more set of My bench.')
  })

  it('keeps to the answers behind the routine', () => {
    renderBench(3, 10, {
      goal: 'fitness',
      sport: null,
      experience: 'beginner',
      timesPerWeek: 1,
      sessionMinutes: 45,
      equipment: ['barbell', 'bench'],
      easeOn: [],
    })

    press('Harder')

    // Three sets are the most for a beginner.
    expect(line()).toHaveTextContent('Harder: My bench, 10 → 12 reps.')
  })

  it('tells the minutes of a shorter or longer routine', () => {
    renderBench(1, 10)

    press('Longer')

    expect(line()).toHaveTextContent(/Longer: \d+ → \d+ min\./)
  })

  it('says plainly when nothing more can change, without an Undo', () => {
    renderBench(2, 5)

    press('Shorter')

    expect(line()).toHaveTextContent('This routine cannot get much shorter.')
    expect(line()).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument()
  })

  it('shows the warm-up sets of an exercise', () => {
    const block = createBlock(
      { kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 90 },
      {
        exercises: [
          createExercise({
            ref: catalogExerciseRef('bench-press'),
            warmup: [
              { value: 5, weightKg: null },
              { value: 3, weightKg: 40 },
            ],
          }),
        ],
      },
    )
    render(
      <RoutinesProvider>
        <PlansProvider>
          <TailorBlocks name="Mine" blocks={[block]} onChange={() => {}} />
        </PlansProvider>
      </RoutinesProvider>,
      { wrapper: MemoryRouter },
    )

    expect(screen.getByText('Warm-up:').parentElement).toHaveTextContent(
      'Warm-up: 5 reps · 3 × 40 kg',
    )
  })
})

it('names what is ready for a light dumbbell when Harder runs out', () => {
  const block = createBlock(
    { kind: 'untilDone', rounds: 4, restBetweenExercises: 0, restBetweenRounds: 90 },
    {
      exercises: [
        createExercise({
          ref: catalogExerciseRef('cossack-squat'),
          targets: [createTarget({ value: 13 })],
        }),
      ],
    },
  )
  const preferences: GeneratorOptions = {
    goal: 'fitness',
    sport: null,
    experience: 'intermediate',
    timesPerWeek: 1,
    sessionMinutes: 30,
    equipment: equipmentPresets.home,
    easeOn: [],
  }
  render(
    <RoutinesProvider>
      <PlansProvider>
        <Controlled initial={[block]} preferences={preferences} />
      </PlansProvider>
    </RoutinesProvider>,
    { wrapper: MemoryRouter },
  )

  press('Harder')
  expect(line()).toHaveTextContent(
    'Harder: Cossack squat, 13 → 15 reps. Ready for a light dumbbell: Cossack squat.',
  )

  press('Harder')
  expect(line()).toHaveTextContent(/cannot get harder.*Ready for a light dumbbell: Cossack squat\./)
})

describe('swapping from the open exercise', () => {
  const openBench = () => fireEvent.click(screen.getByRole('button', { name: /^My bench/ }))
  const alternatives = () => within(screen.getByRole('group', { name: 'Alternatives' }))

  it('shows an alternative first, then uses it, and Undo brings the old one back', () => {
    renderBench(3, 10)
    openBench()
    fireEvent.click(alternatives().getByRole('button', { name: 'Dumbbell bench press' }))

    // Seen, not swapped: and what acts on the bench press is out of the way.
    expect(screen.getByText(/60 kg/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'More: Sets, My bench' })).toBeNull()
    expect(alternatives().queryByRole('button', { name: 'Bench press' })).toBeNull()

    press('Use instead of My bench')

    expect(line()).toHaveTextContent('Dumbbell bench press replaces My bench.')
    expect(line()).toHaveFocus()
    expect(screen.queryByText(/60 kg/)).toBeNull()
    expect(screen.getByRole('button', { name: /^Dumbbell bench press/ })).toHaveAttribute(
      'aria-expanded',
      'false',
    )

    press('Undo')
    expect(screen.getByRole('button', { name: /^My bench/ })).toBeInTheDocument()
    expect(screen.getByText(/60 kg/)).toBeInTheDocument()
  })

  it('has the steppers back after going back', () => {
    renderBench(3, 10)
    openBench()
    fireEvent.click(alternatives().getByRole('button', { name: 'Dumbbell bench press' }))
    press('Back')
    expect(screen.getByRole('button', { name: 'More: Sets, My bench' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Use instead/ })).toBeNull()
  })

  it('offers the closest few that fit the answers, and the picker for the rest', () => {
    renderBench(3, 10, {
      goal: 'fitness',
      sport: null,
      experience: 'intermediate',
      timesPerWeek: 1,
      sessionMinutes: 45,
      equipment: ['dumbbell', 'bench'],
      easeOn: [],
    })
    openBench()

    const names = alternatives()
      .getAllByRole('button')
      .map((button) => button.textContent)
    expect(names.at(-1)).toBe('More')
    const bench = exerciseCatalogById.get('bench-press')
    expect(names.length).toBeLessThanOrEqual(7)
    expect(names.length).toBeLessThan(bench ? alternativeExercises(bench).length : 0)
    expect(names).toContain('Dumbbell bench press')
    expect(names).not.toContain('Incline bench press')

    fireEvent.click(alternatives().getByRole('button', { name: 'More' }))
    expect(screen.getByRole('dialog', { name: 'Swap My bench' })).toHaveFocus()
  })
})
