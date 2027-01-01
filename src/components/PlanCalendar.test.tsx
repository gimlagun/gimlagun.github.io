import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { downloadFile } from '@/lib/downloadFile'
import { testPlan } from '@/test/plans'
import { PlanCalendar } from './PlanCalendar'
import { RoutinesProvider } from './RoutinesProvider'

vi.mock('@/lib/downloadFile', () => ({ downloadFile: vi.fn() }))

const saved = () => String(vi.mocked(downloadFile).mock.lastCall?.[1])

beforeEach(() => {
  vi.mocked(downloadFile).mockClear()
  render(
    <RoutinesProvider>
      <PlanCalendar plan={testPlan({ timesPerWeek: 2 })} />
    </RoutinesProvider>,
    { wrapper: MemoryRouter },
  )
  fireEvent.click(screen.getByRole('button', { name: 'Add to your calendar' }))
})

afterEach(() => {
  Reflect.deleteProperty(navigator, 'standalone')
})

it('starts from the times a week and saves the days picked', () => {
  expect(screen.getByRole('button', { name: 'Monday' })).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(screen.getByRole('button', { name: 'Monday' }))
  fireEvent.click(screen.getByRole('button', { name: 'Saturday' }))
  fireEvent.change(screen.getByLabelText('Time'), { target: { value: '07:30' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save calendar file' }))

  expect(saved()).toContain('BYDAY=TH,SA\r\n')
  expect(saved()).toMatch(/DTSTART:\d{8}T073000/)
  expect(saved()).toContain(`URL:${window.location.origin}/routines`)
  expect(screen.getByRole('status')).toHaveTextContent('File saved')
})

it('asks for a day and a time', () => {
  fireEvent.change(screen.getByLabelText('Time'), { target: { value: '' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save calendar file' }))

  expect(downloadFile).not.toHaveBeenCalled()
  expect(screen.getByRole('status')).toHaveTextContent('Choose at least one day and a time.')
})

it('leaves the link out in the installed app of an iPhone', () => {
  Object.defineProperty(navigator, 'standalone', { value: true, configurable: true })
  fireEvent.click(screen.getByRole('button', { name: 'Save calendar file' }))

  expect(saved()).not.toContain('URL:')
})
