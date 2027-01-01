import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { FormattedText } from './FormattedText'

it('draws lists and bold words, and never HTML', () => {
  const { container } = render(
    <FormattedText text={'<img src="x"> here\n\n- **When:** today\n- Later'} />,
  )
  expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
    'When: today',
    'Later',
  ])
  expect(screen.getByText('When:').tagName).toBe('STRONG')
  expect(screen.getByText('<img src="x"> here')).toBeInTheDocument()
  expect(container.querySelector('img')).toBeNull()
})
