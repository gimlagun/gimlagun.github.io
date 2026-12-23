import { describe, expect, it } from 'vitest'
import {
  clearQuarantine,
  quarantine,
  readQuarantine,
  readValidated,
  readValidatedList,
} from './persistence'

type Item = { id: string; value: number }

function isItem(entry: unknown): entry is Item {
  if (typeof entry !== 'object' || entry === null) {
    return false
  }

  const candidate = entry as Record<string, unknown>
  return typeof candidate.id === 'string' && typeof candidate.value === 'number'
}

function store(key: string, value: unknown): void {
  window.localStorage.setItem(
    `gimlagun:${key}`,
    typeof value === 'string' ? value : JSON.stringify(value),
  )
}

describe('readValidated', () => {
  it('returns the fallback when nothing is stored', () => {
    expect(readValidated('missing', (value) => (isItem(value) ? value : null), null)).toBeNull()
  })

  it('decodes a value that matches the current shape', () => {
    store('item', { id: 'a', value: 1 })

    expect(readValidated('item', (value) => (isItem(value) ? value : null), null)).toEqual({
      id: 'a',
      value: 1,
    })
    expect(readQuarantine()).toEqual([])
  })

  it('quarantines invalid JSON and returns the fallback', () => {
    store('item', '{not json')

    expect(readValidated('item', (value) => (isItem(value) ? value : null), null)).toBeNull()

    const entries = readQuarantine()
    expect(entries).toHaveLength(1)
    expect(entries[0]?.key).toBe('item')
    expect(entries[0]?.reason).toBe('invalid-json')
    expect(entries[0]?.raw).toBe('{not json')
  })

  it('quarantines a value with an outdated shape', () => {
    store('item', { id: 'a', value: 'heavy' })

    expect(readValidated('item', (value) => (isItem(value) ? value : null), null)).toBeNull()
    expect(readQuarantine()[0]?.reason).toBe('invalid-shape')
  })

  it('treats a decoder that throws as an invalid value', () => {
    store('item', { id: 'a', value: 1 })

    const result = readValidated<Item | null>(
      'item',
      () => {
        throw new Error('unexpected')
      },
      null,
    )

    expect(result).toBeNull()
    expect(readQuarantine()[0]?.reason).toBe('invalid-shape')
  })
})

describe('readValidatedList', () => {
  it('keeps the valid entries and quarantines the rest', () => {
    store('items', [
      { id: 'a', value: 1 },
      { id: 'b', value: 'x' },
      { id: 'c', value: 3 },
    ])

    expect(readValidatedList('items', isItem)).toEqual([
      { id: 'a', value: 1 },
      { id: 'c', value: 3 },
    ])

    const entries = readQuarantine()
    expect(entries).toHaveLength(1)
    expect(entries[0]?.reason).toBe('invalid-items')
    expect(entries[0]?.raw).toContain('"b"')
  })

  it('returns an empty list when the stored value is not an array', () => {
    store('items', { id: 'a' })

    expect(readValidatedList('items', isItem)).toEqual([])
    expect(readQuarantine()[0]?.reason).toBe('invalid-shape')
  })

  it('does not quarantine the same value twice', () => {
    store('items', [{ id: 'b', value: 'x' }])

    readValidatedList('items', isItem)
    readValidatedList('items', isItem)

    expect(readQuarantine()).toHaveLength(1)
  })
})

describe('quarantine', () => {
  it('keeps at most the latest ten copies', () => {
    for (let index = 0; index < 12; index += 1) {
      quarantine('items', `raw-${index}`, 'invalid-shape')
    }

    const entries = readQuarantine()
    expect(entries).toHaveLength(10)
    expect(entries[0]?.raw).toBe('raw-11')
  })

  it('clears every saved copy', () => {
    quarantine('items', 'raw', 'invalid-shape')

    clearQuarantine()

    expect(readQuarantine()).toEqual([])
  })
})
