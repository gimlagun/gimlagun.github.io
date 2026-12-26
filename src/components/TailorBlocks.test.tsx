import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { createSetsBlock } from '@/lib/blocks'
import { TailorBlocks } from './TailorBlocks'

describe('TailorBlocks', () => {
  it('shows the warm-up sets of an exercise', () => {
    const block = {
      ...createSetsBlock(),
      warmup: [
        { value: 5, weightKg: null },
        { value: 3, weightKg: 40 },
      ],
    }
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
