import { act, fireEvent, render, screen } from '@testing-library/react'
import { Link, MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { countScreen } from '@/lib/usage'
import { UsageCounter } from './UsageCounter'

vi.mock('@/lib/usage', () => ({ countScreen: vi.fn() }))

afterEach(() => vi.clearAllMocks())

it('counts the first screen and each one opened after it, but not a change of query', async () => {
  render(
    <MemoryRouter initialEntries={['/']}>
      <UsageCounter />
      <Link to="/?week=2">Query</Link>
      <Link to="/history">History</Link>
    </MemoryRouter>,
  )
  await act(async () => fireEvent.click(screen.getByText('Query')))
  await act(async () => fireEvent.click(screen.getByText('History')))

  expect(vi.mocked(countScreen).mock.calls).toEqual([['/'], ['/history']])
})
