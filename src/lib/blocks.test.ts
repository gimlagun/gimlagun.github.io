import { describe, expect, it } from 'vitest'
import {
  blockEntryKeys,
  blockExercises,
  blockIsEmpty,
  blockKindIds,
  blockOccurrences,
  blockSpecs,
  blockTotalEntries,
  createCircuitBlock,
  createEmomBlock,
  createForTimeBlock,
  createIntervalBlock,
  createLadderBlock,
  isBlockKind,
  routineTotalSets,
  sessionTotalSets,
} from './blocks'
import { createExercise, type Routine, type WorkoutSession } from './routines'

describe('block registry', () => {
  it('creates every kind with its own discriminant and an id', () => {
    for (const kind of blockKindIds) {
      const block = blockSpecs[kind].create()
      expect(block.kind).toBe(kind)
      expect(block.id).not.toBe('')
    }
  })

  it('recognizes known kinds only', () => {
    for (const kind of blockKindIds) {
      expect(isBlockKind(kind)).toBe(true)
    }
    expect(isBlockKind('tabata')).toBe(false)
  })

  it('derives exercises, occurrences and entry counts per kind', () => {
    const cases = blockKindIds.map((kind) => {
      const block = blockSpecs[kind].create()
      return {
        kind,
        exercises: blockExercises(block).length,
        occurrences: blockOccurrences(block),
        entries: blockEntryKeys(block).length,
        total: blockTotalEntries(block),
      }
    })

    expect(cases).toEqual([
      { kind: 'sets', exercises: 1, occurrences: 3, entries: 1, total: 3 },
      { kind: 'circuit', exercises: 1, occurrences: 3, entries: 1, total: 3 },
      { kind: 'interval', exercises: 0, occurrences: 8, entries: 1, total: 8 },
      { kind: 'amrap', exercises: 1, occurrences: 0, entries: 1, total: 0 },
      { kind: 'emom', exercises: 1, occurrences: 10, entries: 1, total: 10 },
      { kind: 'ladder', exercises: 1, occurrences: 3, entries: 1, total: 3 },
      { kind: 'forTime', exercises: 1, occurrences: 1, entries: 1, total: 1 },
    ])
  })

  it('counts every exercise in multi-exercise blocks', () => {
    const exercises = [createExercise(), createExercise()]

    const circuit = createCircuitBlock({ exercises, rounds: 3 })
    expect(blockTotalEntries(circuit)).toBe(6)

    const emom = createEmomBlock({ exercises, rounds: 4 })
    expect(blockTotalEntries(emom)).toBe(8)

    const ladder = createLadderBlock({ exercises, scheme: [21, 15, 9] })
    expect(blockTotalEntries(ladder)).toBe(6)

    const forTime = createForTimeBlock({ exercises, rounds: 2 })
    expect(blockTotalEntries(forTime)).toBe(4)
  })

  it('only treats exercise blocks without exercises as empty', () => {
    const interval = createIntervalBlock()
    expect(blockIsEmpty(interval)).toBe(false)

    const circuit = createCircuitBlock({ exercises: [] })
    expect(blockIsEmpty(circuit)).toBe(true)
  })

  it('totals sets for routines and sessions from the same prescription', () => {
    const routine: Routine = {
      id: 'routine-1',
      name: 'Mixed',
      description: '',
      blocks: [blockSpecs.sets.create(), blockSpecs.interval.create(), blockSpecs.amrap.create()],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    }
    const session: WorkoutSession = {
      id: 'session-1',
      routineId: routine.id,
      routineName: routine.name,
      startedAt: '2026-01-01T00:00:00.000Z',
      finishedAt: '2026-01-01T01:00:00.000Z',
      durationSeconds: 3600,
      prescription: routine.blocks,
      items: [],
    }

    expect(routineTotalSets(routine)).toBe(11)
    expect(sessionTotalSets(session)).toBe(11)
  })
})
