import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  defaultRoutineCategoryIds,
  routineDurationIds,
  routineLevelIds,
  type DefaultRoutineCategoryId,
  type RoutineDurationId,
  type RoutineLevelId,
} from '@/data/defaultRoutines'
import { equipmentIds, sportIds, type EquipmentId, type SportId } from '@/data/exercises'
import { usePlans } from '@/hooks/usePlans'
import { matchesEquipment } from '@/lib/filter'
import { swapPreferences } from '@/lib/suggestions'

export type LibraryFilters = {
  query: string
  levels: RoutineLevelId[]
  /** Only routines have one. */
  categories: DefaultRoutineCategoryId[]
  sports: SportId[]
  equipment: EquipmentId[]
  durations: RoutineDurationId[]
}

const noFilters: LibraryFilters = {
  query: '',
  levels: [],
  categories: [],
  sports: [],
  equipment: [],
  durations: [],
}

/** Reads one facet from the address, ignoring values the app does not know. */
function readFacet<T extends string>(params: URLSearchParams, key: string, ids: readonly T[]): T[] {
  const values = params.get(key)?.split(',') ?? []
  return ids.filter((id) => values.includes(id))
}

const filterKeys = ['q', 'level', 'category', 'sport', 'equipment', 'duration']

/** Whether the address says anything about filters, even that the equipment one is off. */
function hasFilterParams(params: URLSearchParams): boolean {
  return filterKeys.some((key) => params.has(key))
}

function sameSet(first: readonly string[], second: readonly string[]): boolean {
  return first.length === second.length && first.every((item) => second.includes(item))
}

/** The equipment the user already gave, when it narrows the list without emptying it. */
function equipmentPreset(
  available: readonly string[] | undefined,
  required: readonly (readonly EquipmentId[])[],
): EquipmentId[] | null {
  if (!available) {
    return null
  }

  const fits = required.filter((equipment) => matchesEquipment(available, equipment))
  return fits.length > 0 && fits.length < required.length
    ? equipmentIds.filter((id) => available.includes(id))
    : null
}

function readFilters(params: URLSearchParams, withCategories: boolean): LibraryFilters {
  return {
    query: params.get('q') ?? '',
    levels: readFacet(params, 'level', routineLevelIds),
    categories: withCategories ? readFacet(params, 'category', defaultRoutineCategoryIds) : [],
    sports: readFacet(params, 'sport', sportIds),
    equipment: readFacet(params, 'equipment', equipmentIds),
    durations: readFacet(params, 'duration', routineDurationIds),
  }
}

function filterParams(filters: LibraryFilters, hasPreset: boolean): URLSearchParams {
  const values = {
    q: filters.query,
    level: filters.levels.join(','),
    category: filters.categories.join(','),
    sport: filters.sports.join(','),
    equipment: filters.equipment.length === 0 && hasPreset ? 'any' : filters.equipment.join(','),
    duration: filters.durations.join(','),
  }

  return new URLSearchParams(Object.entries(values).filter(([, value]) => value !== ''))
}

/** The filters the user chose; the equipment they already gave does not count. */
function facetCount(filters: LibraryFilters, preset: readonly string[] | null): number {
  return (
    filters.levels.length +
    filters.categories.length +
    filters.sports.length +
    (preset && sameSet(filters.equipment, preset) ? 0 : filters.equipment.length) +
    filters.durations.length
  )
}

/**
 * The filters of the library and of the ready-made plans. The address keeps them, so coming back
 * from a routine or a plan restores them. `required` is the equipment each thing of the list needs.
 */
export function useLibraryFilters(
  required: readonly (readonly EquipmentId[])[],
  { withCategories = true }: { withCategories?: boolean } = {},
) {
  const { currentPlan } = usePlans()
  const [searchParams, setSearchParams] = useSearchParams()
  const [preset] = useState(() =>
    equipmentPreset(swapPreferences(currentPlan)?.equipment, required),
  )
  const [filters, setFilters] = useState(() =>
    hasFilterParams(searchParams) || !preset
      ? readFilters(searchParams, withCategories)
      : { ...noFilters, equipment: preset },
  )

  function update(patch: Partial<LibraryFilters>) {
    const next = { ...filters, ...patch }
    setFilters(next)
    setSearchParams(filterParams(next, preset !== null), { replace: true })
  }

  return {
    filters,
    update,
    clear: () => update(noFilters),
    /** The equipment the user already gave, or null when it would change nothing. */
    preset,
    usingPreset: preset !== null && sameSet(filters.equipment, preset),
    count: facetCount(filters, preset),
    /** The filters as an address, for the way back. */
    search: filterParams(filters, preset !== null).toString(),
  }
}

export type LibraryFiltersState = ReturnType<typeof useLibraryFilters>
