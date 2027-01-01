import { act, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { useContext, useLayoutEffect } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { PlansContext } from '@/hooks/usePlans'
import { RoutinesContext } from '@/hooks/useRoutines'
import { deleteAllData } from '@/lib/backup'
import { notifyDataReplaced } from '@/lib/dataEvents'
import { savePlans } from '@/lib/plans'
import { saveRoutines } from '@/lib/routines'
import { testPlan } from '@/test/plans'
import { readAllRaw } from '@/lib/storage'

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
      { wrapper: MemoryRouter },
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
      { wrapper: MemoryRouter },
    )
    expect(seen.ctx?.saveFailed).toBe(false)

    full()
    act(
      () =>
        void seen.ctx?.createPlan({
          name: 'Plan',
          description: '',
          routineIds: [],
          timesPerWeek: 3,
          generator: null,
        }),
    )
    expect(seen.ctx?.saveFailed).toBe(true)
  })
})

describe('a delete from another tab', () => {
  it('is not undone by a reload that was still being applied', () => {
    const timestamp = '2026-01-01T00:00:00.000Z'
    const dates = { createdAt: timestamp, updatedAt: timestamp }
    saveRoutines([
      { id: 'r', name: 'Leg day', description: '', blocks: [], libraryRoutineId: null, ...dates },
    ])
    savePlans([testPlan({ id: 'p', routineIds: ['r'] })])

    let deleteNext = false
    /** Deletes between the commit of a reload and its effects, where a storage event can land. */
    function OtherTab() {
      const routines = useContext(RoutinesContext)?.routines
      useLayoutEffect(() => {
        if (deleteNext) {
          deleteNext = false
          deleteAllData()
          notifyDataReplaced()
        }
      }, [routines])
      return null
    }
    render(
      <RoutinesProvider>
        <PlansProvider>
          <OtherTab />
        </PlansProvider>
      </RoutinesProvider>,
      { wrapper: MemoryRouter },
    )

    deleteNext = true
    act(() => notifyDataReplaced())

    expect(deleteNext).toBe(false)
    expect(readAllRaw()).toEqual({})
  })
})
