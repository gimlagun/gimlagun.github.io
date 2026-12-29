import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { equipmentIds } from '@/data/exercises'
import { createBlock, createExercise, createTarget } from '@/lib/blockHelpers'
import { exerciseCatalogId, exerciseName } from '@/lib/exerciseRef'
import { loadPlans, savePlans, type TrainingPlan } from '@/lib/plans'
import type { GeneratorOptions } from '@/lib/planGenerator'
import { refreshSwaps } from '@/lib/planRefresh'
import { catalogExerciseRef, loadRoutines, saveRoutines, type Routine } from '@/lib/routines'
import { readJson } from '@/lib/storage'
import { PlanRefreshPage } from './PlanRefreshPage'

const stamp = '2026-01-01T00:00:00.000Z'

const OPTIONS: GeneratorOptions = {
  goal: 'strength',
  sport: null,
  experience: 'intermediate',
  weekdays: [1, 3],
  sessionMinutes: 60,
  equipment: [...equipmentIds],
  easeOn: [],
}

function routine(id: string, name: string, catalogIds: string[], extra: Partial<Routine> = {}) {
  return {
    id,
    name,
    description: '',
    blocks: catalogIds.map((catalogId) =>
      createBlock(
        { kind: 'untilDone', rounds: 4, restBetweenExercises: 0, restBetweenRounds: 90 },
        {
          exercises: [
            createExercise({
              id: `${id}-${catalogId}`,
              ref: catalogExerciseRef(catalogId),
              targets: [createTarget({ value: 6, weightKg: 60 })],
            }),
          ],
        },
      ),
    ),
    libraryRoutineId: null,
    createdAt: stamp,
    updatedAt: stamp,
    ...extra,
  } satisfies Routine
}

function plan(extra: Partial<TrainingPlan> = {}): TrainingPlan {
  return {
    id: 'old-plan',
    name: 'My plan',
    description: '',
    startDate: '2026-01-05',
    days: [
      { weekday: 1, routineId: 'push' },
      { weekday: 3, routineId: 'pull' },
    ],
    status: 'active',
    generator: { options: { ...OPTIONS, weekdays: [1, 3, 5] }, seed: 10, custom: true },
    createdAt: stamp,
    updatedAt: stamp,
    ...extra,
  }
}

const pushRoutine = routine('push', 'Push day', ['back-squat', 'bench-press', 'overhead-press'])
const pullRoutine = routine('pull', 'Pull day', ['deadlift', 'barbell-row'])
const push = () => pushRoutine
const pull = () => pullRoutine

function seed(routines = [push(), pull()], plans = [plan()]) {
  saveRoutines(routines)
  savePlans(plans)
}

function renderPage(planId = 'old-plan') {
  return render(
    <MemoryRouter initialEntries={[`/plans/${planId}/refresh`]}>
      <RoutinesProvider>
        <PlansProvider>
          <Routes>
            <Route path="/plans/:planId/refresh" element={<PlanRefreshPage />} />
            <Route path="/plans/:planId" element={<p>plan page</p>} />
          </Routes>
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

const catalogIds = (routines: Routine[]) =>
  routines.flatMap((entry) =>
    entry.blocks
      .flatMap((block) => block.exercises)
      .map((exercise) => exerciseCatalogId(exercise.ref)),
  )

const openDay = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
const drafts = () => readJson<Record<string, unknown>>('form-drafts', {})

function expectedSwaps(seedValue: number, kept: string[] = []) {
  return refreshSwaps([push(), pull()], { ...OPTIONS, weekdays: [1, 3] }, seedValue, kept)
}

describe('PlanRefreshPage', () => {
  it('saves a new plan with the same days, sets and reps and other exercises', () => {
    seed()
    renderPage()

    expect(screen.getByRole('heading', { level: 1, name: 'Refresh exercises' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Build a new week instead' })).toHaveAttribute(
      'href',
      '/plans/generate?refresh=old-plan',
    )
    save()

    const plans = loadPlans()
    expect(plans.find((entry) => entry.id === 'old-plan')?.status).toBe('archived')
    const created = plans.find((entry) => entry.id !== 'old-plan')
    expect(created?.status).toBe('active')
    expect(created?.days.map((day) => day.weekday)).toEqual([1, 3])
    expect(created?.generator).toMatchObject({ seed: 11, custom: true })
    expect(created?.generator?.options.weekdays).toEqual([1, 3])

    const fresh = loadRoutines().filter((entry) => !['push', 'pull'].includes(entry.id))
    expect(fresh.map((entry) => entry.name)).toEqual(['Push day 2', 'Pull day 2'])
    for (const entry of fresh) {
      for (const block of entry.blocks) {
        expect(block.format).toMatchObject({ rounds: 4, restBetweenRounds: 90 })
      }
    }
    const before = [...catalogIds([push(), pull()])]
    const after = catalogIds(fresh)
    expect(after).toHaveLength(before.length)
    expect(after.filter((id, index) => id !== before[index]).length).toBe(
      expectedSwaps(11).flat().length,
    )
    expect(expectedSwaps(11).flat().length).toBeGreaterThan(0)
    expect(screen.getByText('plan page')).toBeInTheDocument()
  })

  it('leaves the old routines untouched', () => {
    seed()
    renderPage()
    save()

    const old = loadRoutines().filter((entry) => ['push', 'pull'].includes(entry.id))
    expect(old).toEqual([push(), pull()])
  })

  it('keeps an exercise: the original returns with its sets, reps and weight', () => {
    seed()
    renderPage()
    openDay(/^Monday/)

    const squat = expectedSwaps(11)[0]?.find((swap) => swap.blockIndex === 0)
    expect(squat).toBeDefined()
    expect(screen.getAllByText(/^was /).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'Keep Back squat' }))
    expect(screen.queryByRole('button', { name: 'Keep Back squat' })).not.toBeInTheDocument()
    expect(document.activeElement).not.toBe(document.body)

    save()
    const created = loadRoutines().find((entry) => entry.name === 'Push day 2')
    const first = created?.blocks[0]
    expect(
      first &&
        exerciseCatalogId(
          first.exercises[0]?.ref ?? { source: 'custom', name: '', description: '' },
        ),
    ).toBe('back-squat')
    expect(first?.exercises[0]?.targets[0]?.weightKg).toBe(60)
    const rest = expectedSwaps(11, ['push:push-back-squat'])
    expect(catalogIds(created ? [created] : []).slice(1)).toEqual(
      catalogIds([push()])
        .slice(1)
        .map((id, index) => rest[0]?.[index]?.exerciseId ?? id),
    )
  })

  it('combines the refresh with the amounts the user changes', () => {
    seed()
    renderPage()
    openDay(/^Monday/)

    const squat = expectedSwaps(11)[0]?.find((swap) => swap.blockIndex === 0)
    const name = exerciseName(catalogExerciseRef(squat?.exerciseId ?? ''), 'en')
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${name}`) }))
    fireEvent.click(screen.getByRole('button', { name: `More: Sets, ${name}` }))
    save()

    const created = loadRoutines().find((entry) => entry.name === 'Push day 2')
    const block = created?.blocks[0]
    expect(block?.format).toMatchObject({ rounds: 5 })
    expect(catalogIds(created ? [created] : [])[0]).toBe(squat?.exerciseId)
  })

  it('tries other exercises, keeping the kept ones', () => {
    seed()
    renderPage()
    openDay(/^Monday/)
    fireEvent.click(screen.getByRole('button', { name: 'Keep Back squat' }))
    fireEvent.click(screen.getByRole('button', { name: 'Try other exercises' }))
    save()

    const created = loadRoutines().find((entry) => entry.name === 'Push day 2')
    expect(loadPlans().find((entry) => entry.id !== 'old-plan')?.generator?.seed).toBe(12)
    expect(catalogIds(created ? [created] : [])[0]).toBe('back-squat')
    const later = expectedSwaps(12, ['push:push-back-squat'])[0] ?? []
    const original = catalogIds([push()])
    expect(catalogIds(created ? [created] : [])).toEqual(
      original.map(
        (id, index) => later.find((swap) => swap.blockIndex === index)?.exerciseId ?? id,
      ),
    )
  })

  it('works with a routine kept only for the plan', () => {
    seed([push(), pull()].map((entry) => ({ ...entry, planOnly: true as const })))
    renderPage()
    expect(screen.getByRole('button', { name: /^Monday/ })).toBeInTheDocument()
    save()

    expect(loadPlans().find((entry) => entry.id === 'old-plan')?.status).toBe('archived')
    const stored = loadRoutines()
    expect(stored.filter((entry) => entry.planOnly)).toHaveLength(2)
    const created = loadPlans().find((entry) => entry.id !== 'old-plan')
    expect(created?.days).toHaveLength(2)
    for (const day of created?.days ?? []) {
      expect(stored.some((entry) => entry.id === day.routineId && !entry.planOnly)).toBe(true)
    }
  })

  it('keeps the edits after leaving and restores them', () => {
    seed()
    const first = renderPage()
    expect(drafts()).toEqual({})
    openDay(/^Monday/)
    fireEvent.click(screen.getByRole('button', { name: 'Keep Back squat' }))
    expect(Object.keys(drafts())).toEqual(['refresh:old-plan'])
    first.unmount()

    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Restore' }))
    save()

    const created = loadRoutines().find((entry) => entry.name === 'Push day 2')
    expect(catalogIds(created ? [created] : [])[0]).toBe('back-squat')
    expect(drafts()).toEqual({})
  })

  it('shows the not-found state without a generator or a plan', () => {
    seed([push(), pull()], [plan({ generator: null })])
    const first = renderPage()
    expect(screen.getByRole('heading', { name: /not found/i })).toBeInTheDocument()
    first.unmount()

    renderPage('missing')
    expect(screen.getByRole('heading', { name: /not found/i })).toBeInTheDocument()
  })

  it('offers only a new week when two routines share a name', () => {
    seed([push(), { ...pull(), name: 'push DAY' }])
    renderPage()

    expect(screen.queryByRole('button', { name: 'Save plan' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Build a new week instead' })).toBeInTheDocument()
  })
})
