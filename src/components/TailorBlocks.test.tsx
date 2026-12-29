import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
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
      weekdays: [1],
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
    )

    expect(screen.getByText('Warm-up:').parentElement).toHaveTextContent('Warm-up: 5 · 3 × 40 kg')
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
    weekdays: [1],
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
  )

  press('Harder')
  expect(line()).toHaveTextContent(
    'Harder: Cossack squat, 13 → 15 reps. Ready for a light dumbbell: Cossack squat.',
  )

  press('Harder')
  expect(line()).toHaveTextContent(/cannot get harder.*Ready for a light dumbbell: Cossack squat\./)
})
