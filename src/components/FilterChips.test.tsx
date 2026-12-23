import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FilterChips } from './FilterChips'
import { toggleSelection } from '@/lib/filter'

const options = [
  { id: 'alpha', label: 'Alpha' },
  { id: 'beta', label: 'Beta' },
  { id: 'gamma', label: 'Gamma' },
]

function Harness({ visibleLimit }: { visibleLimit?: number }) {
  const [selected, setSelected] = useState<string[]>([])

  return (
    <FilterChips
      legend="Things"
      allLabel="All things"
      options={options}
      selected={selected}
      onToggle={(id) => setSelected((previous) => toggleSelection(previous, id))}
      onClear={() => setSelected([])}
      visibleLimit={visibleLimit}
    />
  )
}

describe('FilterChips', () => {
  it('keeps several chips selected at once', () => {
    render(<Harness />)

    fireEvent.click(screen.getByRole('button', { name: 'Alpha' }))
    fireEvent.click(screen.getByRole('button', { name: 'Beta' }))

    expect(screen.getByRole('button', { name: 'Alpha' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Beta' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Gamma' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('clears the whole facet from the all chip', () => {
    render(<Harness />)

    fireEvent.click(screen.getByRole('button', { name: 'Alpha' }))
    fireEvent.click(screen.getByRole('button', { name: 'All things' }))

    expect(screen.getByRole('button', { name: 'Alpha' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'All things' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('reveals the remaining options on demand', () => {
    render(<Harness visibleLimit={2} />)

    expect(screen.queryByRole('button', { name: 'Gamma' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /show all/i }))

    expect(screen.getByRole('button', { name: 'Gamma' })).toBeInTheDocument()
  })

  it('keeps selected options visible after collapsing again', () => {
    render(<Harness visibleLimit={2} />)

    fireEvent.click(screen.getByRole('button', { name: /show all/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Gamma' }))
    fireEvent.click(screen.getByRole('button', { name: /show less/i }))

    expect(screen.getByRole('button', { name: 'Gamma' })).toHaveAttribute('aria-pressed', 'true')
  })
})
