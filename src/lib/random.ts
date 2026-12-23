/** Deterministic random source: the same seed always gives the same sequence. */
export type Rng = {
  next: () => number
  /** Integer in [0, maxExclusive). */
  int: (maxExclusive: number) => number
  pick: <T>(items: readonly T[]) => T | undefined
}

/** mulberry32: small, fast and good enough for plan variation. */
export function createRng(seed: number): Rng {
  let state = seed >>> 0

  function next(): number {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }

  return {
    next,
    int: (maxExclusive) => Math.floor(next() * maxExclusive),
    pick: <T>(items: readonly T[]) =>
      items.length === 0 ? undefined : items[Math.floor(next() * items.length)],
  }
}

/** Stable 32-bit seed from a string, for seeds derived from ids or answers. */
export function hashString(value: string): number {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }

  return hash >>> 0
}
