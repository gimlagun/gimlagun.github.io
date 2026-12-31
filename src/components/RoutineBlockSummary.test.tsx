import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { createBlock, createExercise, createTarget } from '@/lib/blockHelpers'
import type { Format } from '@/lib/blockModel'
import { customExerciseRef } from '@/lib/routines'
import { RoutineBlockSummary } from './RoutineBlockSummary'

const format: Format = {
  kind: 'untilDone',
  rounds: 3,
  restBetweenExercises: 0,
  restBetweenRounds: 90,
}

function show(targets: ReturnType<typeof createTarget>[], note = '') {
  return render(
    <MemoryRouter>
      <RoutineBlockSummary
        block={createBlock(format, {
          exercises: [createExercise({ ref: customExerciseRef('Press'), note, targets })],
        })}
      />
    </MemoryRouter>,
  )
}

describe('RoutineBlockSummary effort and notes', () => {
  it('shows the effort after the amount and the weight', () => {
    show([createTarget({ value: 8, weightKg: 60, rpe: 8 })])
    expect(screen.getByText('8 reps · 60 kg · RPE 8')).toBeInTheDocument()
  })

  it('shows each round with its own weight, and the effort once when it is the same', () => {
    show([
      createTarget({ value: 8, weightKg: 60, rpe: 8 }),
      createTarget({ value: 6, weightKg: 70, rpe: 8 }),
      createTarget({ value: 6, weightKg: 70, rpe: 8 }),
    ])
    expect(screen.getByText('8 × 60 kg · 6 × 70 kg · 6 × 70 kg · RPE 8')).toBeInTheDocument()
  })

  it('shows the effort of each round when it changes', () => {
    show([
      createTarget({ value: 8, weightKg: 60, rpe: 7 }),
      createTarget({ value: 6, weightKg: 70, rpe: 9 }),
      createTarget({ value: 6, weightKg: 70 }),
    ])
    expect(
      screen.getByText('8 × 60 kg (RPE 7) · 6 × 70 kg (RPE 9) · 6 × 70 kg'),
    ).toBeInTheDocument()
  })

  it('shows the note of the exercise under it', () => {
    show([createTarget()], '3 s down')
    expect(screen.getByText('3 s down')).toBeInTheDocument()
  })
})

describe('RoutineBlockSummary amounts', () => {
  it('says reps once for rounds without a weight, and with a range', () => {
    show([createTarget({ value: 10 }), createTarget({ value: 8 }), createTarget({ value: 6 })])
    expect(screen.getByText('10 · 8 · 6 reps')).toBeInTheDocument()
    show([createTarget({ value: { min: 8, max: 12 } })])
    expect(screen.getByText('8–12 reps')).toBeInTheDocument()
  })

  it('says one rep in the singular', () => {
    show([createTarget({ value: 1, weightKg: 100 })])
    expect(screen.getByText('1 rep · 100 kg')).toBeInTheDocument()
  })
})

describe('RoutineBlockSummary windows', () => {
  const every = (rounds: number, rest = 0, per: 'round' | 'exercise' = 'round'): Format => ({
    kind: 'every',
    rounds,
    seconds: 180,
    per,
    restBetweenRounds: rest,
  })
  const summary = (window: Format, names = ['Press']) =>
    render(
      <MemoryRouter>
        <RoutineBlockSummary
          block={createBlock(window, {
            exercises: names.map((name) => createExercise({ ref: customExerciseRef(name) })),
          })}
        />
      </MemoryRouter>,
    )

  it.each([
    [every(4), ['Press'], '4 sets · New set every 3 min'],
    // No next set to wait for, and a rest that moves the next one.
    [every(1), ['Press'], '1 set · Set duration: 3 min'],
    [every(4, 60), ['Press'], '4 sets · Set duration: 3 min · Rest: 1 min'],
    [every(4), ['Press', 'Row'], '4 rounds · New round every 3 min'],
    [every(4, 0, 'exercise'), ['Press', 'Row'], '4 rounds · New exercise every 3 min'],
  ])('describes %j', (window, names, text) => {
    summary(window, names)
    expect(screen.getByText(text)).toBeInTheDocument()
  })
})
