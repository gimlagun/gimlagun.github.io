import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { convertBlocks } from '@/lib/convertBlocks'
import { createForTimeBlock, createLadderBlock } from '@/lib/upgrade/oldFactories'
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

const prescription = convertBlocks([
  createForTimeBlock({ id: 'ft' }),
  createLadderBlock({ id: 'la' }),
])
const session: WorkoutSession = {
  id: 's',
  routineId: 'r',
  routineName: 'Chipper',
  startedAt: '2026-01-01T10:00:00.000Z',
  finishedAt: '2026-01-01T11:00:00.000Z',
  durationSeconds: 3000,
  prescription,
  items: [],
  plan: null,
  notes: '',
}

describe('SessionCard block times', () => {
  it('shows one line per timed block, in order, without opening the details', () => {
    card({ ...session, blockTimes: { la: [90], ft: [754] } })

    const lines = screen.getAllByRole('listitem').map((item) => item.textContent)
    expect(lines[0]).toBe('For time · 12:34')
    expect(lines[1]).toBe('Ladder · 1:30')
  })

  it('shows the best time of a repeated block, and all of them when there are several', () => {
    card({ ...session, blockTimes: { ft: [754, 700, 720] } })

    expect(screen.getAllByRole('listitem')[0]?.textContent).toBe(
      'For time · 11:40 (12:34 · 11:40 · 12:00)',
    )
  })

  it('shows nothing for a session without times', () => {
    card(session)
    expect(screen.queryByText(/For time/)).not.toBeInTheDocument()
  })
})
