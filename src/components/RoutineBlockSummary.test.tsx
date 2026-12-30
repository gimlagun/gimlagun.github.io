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
    expect(screen.getByText('8 · 60 kg · RPE 8')).toBeInTheDocument()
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
