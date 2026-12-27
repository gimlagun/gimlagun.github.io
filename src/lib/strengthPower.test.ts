// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import {
  equipmentPresetIds,
  equipmentPresets,
  groundedPowerIds,
  jumpLadder,
} from '@/data/planTemplates'
import type * as AgeDials from './ageDials'
import { blockExercises } from './blocks'
import { exerciseCatalogId } from './exerciseRef'
import { easeOnAreaIds, experienceLevelIds } from './planGenerator'
import { generateRoutine, type RoutineRequest } from './routineGenerator'
import type { RoutineBlock } from './routines'

const dials = vi.hoisted(() => ({ power: true }))

// Without its share, power never comes: the same routine, without the block.
vi.mock('./ageDials', async (importOriginal) => {
  const actual = await importOriginal<typeof AgeDials>()
  return {
    ...actual,
    ageDials: (age: number | null) => ({
      ...actual.ageDials(age),
      power: dials.power ? 1 : 0,
    }),
  }
})

const idsOf = (block: RoutineBlock) =>
  block.kind === 'interval'
    ? []
    : blockExercises(block).map((exercise) => exerciseCatalogId(exercise.ref) ?? '')
const isPower = (block: RoutineBlock) =>
  idsOf(block).some((id) => groundedPowerIds.includes(id) || id in jumpLadder)

function build(request: RoutineRequest, seed: number, power: boolean) {
  dials.power = power
  return generateRoutine(request, {
    seed,
    t: (key: string) => key,
    language: 'en',
    favoriteKeys: [],
    performedCatalogIds: [],
  } as Parameters<typeof generateRoutine>[1])
}

describe('power in strength routines', () => {
  it.each([30, 45, 60, 75] as const)(
    'costs the two main lifts nothing in %i minutes',
    (minutes) => {
      let withPower = 0
      for (const experience of experienceLevelIds) {
        for (const preset of equipmentPresetIds) {
          for (const area of [null, ...easeOnAreaIds]) {
            for (let seed = 1; seed <= 6; seed += 1) {
              const request: RoutineRequest = {
                focus: 'full-body',
                goal: 'strength',
                minutes,
                experience,
                equipment: equipmentPresets[preset],
                easeOn: area ? [area] : [],
              }
              const { routine } = build(request, seed, true)
              const plain = build(request, seed, false).routine
              const label = `${experience} ${preset} ${area} ${seed}`
              const at = routine.blocks.findIndex(isPower)
              if (at < 0) {
                expect(routine.blocks.length, label).toBe(plain.blocks.length)
                continue
              }

              withPower += 1
              expect(at, label).toBe(1)
              const setsOf = (block: RoutineBlock | undefined) =>
                block && 'sets' in block ? block.sets : 0
              const after = routine.blocks.slice(2)
              for (const block of plain.blocks.slice(1, 3)) {
                const same = after.find((other) => idsOf(other)[0] === idsOf(block)[0])
                expect(setsOf(same), label).toBeGreaterThanOrEqual(setsOf(block))
              }
            }
          }
        }
      }
      expect(withPower).toBeGreaterThan(50)
    },
  )
})
