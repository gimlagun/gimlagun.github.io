import { afterEach, describe, expect, it } from 'vitest'
import { applyBackup, createBackup, deleteAllData } from './backup'
import { createLadderBlock } from './blocks'
import {
  isPlanDraft,
  isRoutineDraft,
  loadFormDraft,
  removeFormDraft,
  saveFormDraft,
} from './formDrafts'

afterEach(() => window.localStorage.clear())

const plan = { name: 'My plan', description: '', startDate: '2026-12-23', dayRoutines: { 1: 'a' } }

describe('form drafts', () => {
  it('keeps one draft per form', () => {
    saveFormDraft('plan:new', plan)
    saveFormDraft('plan:a', { ...plan, name: 'Other' })
    removeFormDraft('plan:a')

    expect(loadFormDraft('plan:new', isPlanDraft)).toEqual({ ...plan, dayRoutines: { '1': 'a' } })
    expect(loadFormDraft('plan:a', isPlanDraft)).toBeNull()
  })

  it('ignores drafts with another shape', () => {
    saveFormDraft('routine:new', { name: 'Legs', description: '', blocks: [{ kind: 'nope' }] })
    expect(loadFormDraft('routine:new', isRoutineDraft)).toBeNull()

    window.localStorage.setItem('gimlagun:form-drafts', '[1')
    expect(loadFormDraft('routine:new', isRoutineDraft)).toBeNull()
  })

  it('accepts blocks that are not filled in yet', () => {
    const block = { ...createLadderBlock(), scheme: [], exercises: [] }
    expect(isRoutineDraft({ name: '', description: '', blocks: [block] })).toBe(true)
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
