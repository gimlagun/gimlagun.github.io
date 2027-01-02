import { afterEach, describe, expect, it } from 'vitest'
import { applyBackup, createBackup, deleteAllData } from './backup'
import { createBlock, createFormat } from './blockHelpers'
import { createSetsBlock as createOldSetsBlock } from './upgrade/oldFactories'
import {
  isGeneratedPlanDraft,
  isLibraryPlanDraft,
  isPlanImportDraft,
  isPlanDraft,
  isRoutineDraft,
  loadFormDraft,
  removeFormDraft,
  saveFormDraft,
} from './formDrafts'

afterEach(() => window.localStorage.clear())

const plan = { name: 'My plan', description: '', timesPerWeek: 3, sessions: ['a'] }

describe('form drafts', () => {
  it('keeps one draft per form', () => {
    saveFormDraft('plan:new', plan)
    saveFormDraft('plan:a', { ...plan, name: 'Other' })
    removeFormDraft('plan:a')

    expect(loadFormDraft('plan:new', isPlanDraft)).toEqual(plan)
    expect(loadFormDraft('plan:a', isPlanDraft)).toBeNull()
  })

  it('ignores drafts with another shape', () => {
    saveFormDraft('routine:new', { name: 'Legs', description: '', blocks: [{ kind: 'nope' }] })
    expect(loadFormDraft('routine:new', isRoutineDraft)).toBeNull()

    window.localStorage.setItem('gimlagun:form-drafts', '[1')
    expect(loadFormDraft('routine:new', isRoutineDraft)).toBeNull()
  })

  it('accepts blocks that are not filled in yet', () => {
    const block = { ...createBlock(createFormat('forTime')), exercises: [] }
    // A draft from before the field existed.
    expect(isRoutineDraft({ name: '', description: '', blocks: [block] })).toBe(true)
    expect(isRoutineDraft({ name: '', description: '', readySeconds: null, blocks: [block] })).toBe(
      true,
    )
  })

  it('drops a draft made with the old blocks, without a word', () => {
    const old = { name: 'Legs', description: '', blocks: [createOldSetsBlock()] }
    saveFormDraft('routine:new', old)
    expect(loadFormDraft('routine:new', isRoutineDraft)).toBeNull()

    const block = createBlock(createFormat('amrap'))
    saveFormDraft('routine:new', { ...old, blocks: [block] })
    expect(loadFormDraft('routine:new', isRoutineDraft)).not.toBeNull()
  })

  it('goes away with the rest of the data', () => {
    saveFormDraft('plan:new', plan)
    applyBackup(createBackup())
    expect(loadFormDraft('plan:new', isPlanDraft)).toBeNull()

    saveFormDraft('plan:new', plan)
    deleteAllData()
    expect(loadFormDraft('plan:new', isPlanDraft)).toBeNull()
  })
})

describe('plan preview drafts', () => {
  const base = {
    options: {
      goal: 'fitness',
      sport: null,
      experience: 'beginner',
      timesPerWeek: 2,
      sessionMinutes: 45,
      equipment: [],
      easeOn: [],
    },
    seed: 1,
    notes: [{ code: 'over-budget' }],
    swaps: { 'routine:A': [{ blockIndex: 0, exerciseIndex: 0, exerciseId: 'x' }] },
    generation: 0,
    dayVariation: 0,
    edited: true,
    name: null,
    source: {
      planSourceVersion: 1,
      name: 'Plan',
      days: [{ routine: 'A' }],
      routines: [
        {
          name: 'A',
          blocks: [{ kind: 'sets', exercise: 'push-up', sets: 3, reps: 10 }],
        },
      ],
    },
  }

  it('accepts every kind of edit and rejects damaged generated plan drafts', () => {
    expect(isGeneratedPlanDraft(base)).toBe(true)
    const edits = [
      { blockIndex: 0, sets: 4 },
      { blockIndex: 0, exerciseIndex: 0, value: 12 },
      { blockIndex: 0, exerciseIndex: 0, remove: true },
    ]
    expect(isGeneratedPlanDraft({ ...base, swaps: { 'routine:A': edits } })).toBe(true)
    expect(isGeneratedPlanDraft({ ...base, swaps: { a: [{ blockIndex: 0, sets: 0.5 }] } })).toBe(
      false,
    )
    expect(
      isGeneratedPlanDraft({ ...base, swaps: { a: [{ blockIndex: 0, exerciseIndex: 0 }] } }),
    ).toBe(false)
    expect(
      isGeneratedPlanDraft({
        ...base,
        swaps: { a: [{ blockIndex: 0, exerciseIndex: 0, remove: false }] },
      }),
    ).toBe(false)
    expect(isGeneratedPlanDraft({ ...base, swaps: { a: [{ blockIndex: -1 }] } })).toBe(false)
    expect(isGeneratedPlanDraft({ ...base, options: { ...base.options, timesPerWeek: 0 } })).toBe(
      false,
    )
    expect(isGeneratedPlanDraft({ ...base, source: { name: 'x' } })).toBe(false)
  })

  it('rejects damaged AI plan drafts', () => {
    const draft = {
      goal: '',
      timesPerWeek: 2,
      includeTraining: false,
      sessionMinutes: 45,
      experience: 'beginner',
      equipment: ['dumbbell'],
      easeOn: ['knees'],
      notes: '',
      answer: '',
      reviewing: false,
      overrides: { 'Mystery press': 'free' },
      swaps: {},
      request: '',
      name: null,
    }
    expect(isPlanImportDraft(draft)).toBe(true)
    expect(isPlanImportDraft({ ...draft, timesPerWeek: 8 })).toBe(false)
    expect(isPlanImportDraft({ ...draft, sessionMinutes: 0 })).toBe(false)
    expect(isPlanImportDraft({ ...draft, experience: 'expert' })).toBe(false)
    expect(isPlanImportDraft({ ...draft, equipment: ['spaceship'] })).toBe(false)
    expect(isPlanImportDraft({ ...draft, easeOn: ['ego'] })).toBe(false)
    expect(isPlanImportDraft({ ...draft, overrides: { a: 1 } })).toBe(false)
    expect(isPlanImportDraft({ ...draft, answer: undefined })).toBe(false)
  })

  it('rejects damaged library plan drafts', () => {
    const draft = { timesPerWeek: 2, name: null }
    expect(isLibraryPlanDraft(draft)).toBe(true)
    expect(isLibraryPlanDraft({ ...draft, timesPerWeek: 8 })).toBe(false)
  })
})
