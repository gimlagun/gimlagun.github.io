import { act, render } from '@testing-library/react'
import { useContext } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { PlansContext } from '@/hooks/usePlans'
import { RoutinesContext } from '@/hooks/useRoutines'
import { notifyDataReplaced } from '@/lib/dataEvents'

function full() {
  return vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
    throw new DOMException('full', 'QuotaExceededError')
  })
}

afterEach(() => vi.restoreAllMocks())

describe('RoutinesProvider and storage', () => {
  function setup() {
    const seen: { ctx: React.ContextType<typeof RoutinesContext> } = { ctx: null }
    function Probe() {
      seen.ctx = useContext(RoutinesContext)
      return null
    }
    render(
      <RoutinesProvider>
        <Probe />
      </RoutinesProvider>,
    )
    return seen
  }
  const input = { name: 'Leg day', description: '', blocks: [] }

  it('does not fail on load, reports a failed write and clears on success or reload', () => {
    const seen = setup()
    expect(seen.ctx?.saveFailed).toBe(false)

    const spy = full()
    act(() => void seen.ctx?.createRoutine(input))
    expect(seen.ctx?.saveFailed).toBe(true)

    spy.mockRestore()
    act(() => void seen.ctx?.createRoutine({ ...input, name: 'Arms' }))
    expect(seen.ctx?.saveFailed).toBe(false)

    full()
    act(() => void seen.ctx?.createRoutine({ ...input, name: 'Back' }))
    expect(seen.ctx?.saveFailed).toBe(true)
    act(() => notifyDataReplaced())
    expect(seen.ctx?.saveFailed).toBe(false)
  })
})

describe('PlansProvider and storage', () => {
  it('reports a plan that could not be stored', () => {
    const seen: { ctx: React.ContextType<typeof PlansContext> } = { ctx: null }
    function Probe() {
      seen.ctx = useContext(PlansContext)
      return null
    }
    render(
      <RoutinesProvider>
        <PlansProvider>
          <Probe />
        </PlansProvider>
      </RoutinesProvider>,
    )
    expect(seen.ctx?.saveFailed).toBe(false)

    full()
    act(
      () =>
        void seen.ctx?.createPlan({
          name: 'Plan',
          description: '',
          startDate: '2026-01-05',
          days: [],
          generator: null,
        }),
    )
    expect(seen.ctx?.saveFailed).toBe(true)
  })
})
