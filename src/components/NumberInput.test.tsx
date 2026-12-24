import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { NumberInput } from './NumberInput'

function Harness({
  initial = null,
  min,
  max,
  integer,
}: {
  initial?: number | null
  integer?: boolean
  min?: number
  max?: number
}) {
  const [value, setValue] = useState<number | null>(initial)

  return (
    <>
      <NumberInput
        aria-label="Amount"
        value={value}
        min={min}
        max={max}
        integer={integer}
        onValueChange={setValue}
      />
      <output data-testid="value">{value === null ? 'empty' : value}</output>
    </>
  )
}

describe('NumberInput', () => {
  it('keeps the typed text while committing decimals', () => {
    render(<Harness />)
    const input = screen.getByLabelText('Amount')

    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '12.' } })

    expect(input).toHaveValue('12.')
    expect(screen.getByTestId('value')).toHaveTextContent('12')

    fireEvent.change(input, { target: { value: '12.5' } })

    expect(input).toHaveValue('12.5')
    expect(screen.getByTestId('value')).toHaveTextContent('12.5')
  })

  it('accepts a comma as decimal separator', () => {
    render(<Harness />)
    const input = screen.getByLabelText('Amount')

    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '2,5' } })

    expect(screen.getByTestId('value')).toHaveTextContent('2.5')
  })

  it('allows clearing the field and reports an empty value', () => {
    render(<Harness initial={45} />)
    const input = screen.getByLabelText('Amount')

    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '' } })

    expect(input).toHaveValue('')
    expect(screen.getByTestId('value')).toHaveTextContent('empty')
  })

  it('clamps the committed value but keeps the typed text until blur', () => {
    render(<Harness initial={30} min={10} max={60} />)
    const input = screen.getByLabelText('Amount')

    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '5' } })

    expect(input).toHaveValue('5')
    expect(screen.getByTestId('value')).toHaveTextContent('10')

    fireEvent.blur(input)

    expect(input).toHaveValue('10')
  })

  it('follows external value changes when not focused', () => {
    const { rerender } = render(
      <NumberInput aria-label="Amount" value={10} onValueChange={() => {}} />,
    )

    expect(screen.getByLabelText('Amount')).toHaveValue('10')

    rerender(<NumberInput aria-label="Amount" value={20} onValueChange={() => {}} />)

    expect(screen.getByLabelText('Amount')).toHaveValue('20')
  })

  it('treats a non-finite parse as empty', () => {
    render(<Harness initial={5} />)
    const input = screen.getByLabelText('Amount')

    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '1e999' } })

    expect(screen.getByTestId('value')).toHaveTextContent('empty')
  })

  it('rounds the reported value with integer but keeps the typed text', () => {
    render(<Harness integer />)
    const input = screen.getByLabelText('Amount')

    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '2,5' } })

    expect(input).toHaveValue('2,5')
    expect(screen.getByTestId('value')).toHaveTextContent('3')

    fireEvent.blur(input)

    expect(input).toHaveValue('3')
  })
})
