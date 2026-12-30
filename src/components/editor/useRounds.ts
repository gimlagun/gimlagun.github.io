import { useRef } from 'react'
import type { Block, Exercise } from '@/lib/blockModel'
import { withRounds } from '@/lib/blockRounds'

/**
 * Changes the number of rounds as it is typed. Retyping 3 as 4 goes through an empty field, which
 * counts as 1 and drops the targets of the other rounds: they come back with the next number, as
 * long as nothing else changed the exercises.
 */
export function useRounds(block: Block, onChange: (next: Block) => void) {
  const kept = useRef<{ result: Exercise[]; full: Exercise[] } | null>(null)

  return (rounds: number) => {
    if (block.format.kind === 'amrap' || block.format.rounds === rounds) {
      return
    }

    const full = kept.current?.result === block.exercises ? kept.current.full : block.exercises
    const next = withRounds({ ...block, exercises: full }, rounds)
    kept.current = { result: next.exercises, full }
    onChange(next)
  }
}
