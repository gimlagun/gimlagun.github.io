import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { createForTimeBlock, createLadderBlock } from '@/lib/blocks'
import type { WorkoutSession } from '@/lib/routines'
import { SessionCard } from './SessionCard'

function card(session: WorkoutSession) {
  return render(
    <SessionCard
      session={session}
      unit="kg"
      onSaveActual={vi.fn(() => true)}
      onSaveNotes={vi.fn(() => true)}
      onDelete={vi.fn()}
    />,
  )
}

const forTime = createForTimeBlock({ id: 'ft' })
const ladder = createLadderBlock({ id: 'la' })
const session: WorkoutSession = {
  id: 's',
  routineId: 'r',
  routineName: 'Chipper',
  startedAt: '2026-01-01T10:00:00.000Z',
  finishedAt: '2026-01-01T11:00:00.000Z',
  durationSeconds: 3000,
  prescription: [forTime, ladder],
  items: [],
  plan: null,
  notes: '',
}

describe('SessionCard block times', () => {
  it('shows one line per timed block, in order, without opening the details', () => {
    card({ ...session, blockTimes: { la: 90, ft: 754 } })

    const lines = screen.getAllByRole('listitem').map((item) => item.textContent)
    expect(lines[0]).toBe('For time · 12:34')
    expect(lines[1]).toBe('Ladder · 1:30')
  })

  it('shows nothing for a session without times', () => {
    card(session)
    expect(screen.queryByText(/For time/)).not.toBeInTheDocument()
  })
})
