import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { PlansProvider } from '@/components/PlansProvider'
import { createRoutineFromDefault, defaultRoutines } from '@/data/defaultRoutines'
import { saveLibraryDraft } from '@/lib/libraryVersion'
import { LibraryRoutinePage } from '@/pages/LibraryRoutinePage'

const url = `${window.location.origin}/library/push-day`
const originalNote = /opens the original routine/

function stubNavigator(values: { share?: unknown; clipboard?: unknown }) {
  for (const key of ['share', 'clipboard'] as const) {
    Object.defineProperty(navigator, key, { configurable: true, value: values[key] })
  }
}

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/library/push-day']}>
      <RoutinesProvider>
        <PlansProvider>
          <Routes>
            <Route path="/library/:routineId" element={<LibraryRoutinePage />} />
          </Routes>
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

const press = () => fireEvent.click(screen.getByRole('button', { name: 'Share' }))

afterEach(() => {
  Reflect.deleteProperty(navigator, 'share')
  Reflect.deleteProperty(navigator, 'clipboard')
})

describe('sharing a library routine', () => {
  it('hands the link to the share sheet', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    stubNavigator({ share })
    renderPage()
    press()

    await waitFor(() => expect(share).toHaveBeenCalledWith({ title: 'Push day', url }))
    expect(screen.queryByText(originalNote)).not.toBeInTheDocument()
  })

  it('does not copy the link when the share sheet is closed', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('closed', 'AbortError'))
    const writeText = vi.fn()
    stubNavigator({ share, clipboard: { writeText } })
    renderPage()
    press()

    await waitFor(() => expect(share).toHaveBeenCalled())
    expect(writeText).not.toHaveBeenCalled()
  })

  it('copies the link where there is no share sheet', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    stubNavigator({ clipboard: { writeText } })
    renderPage()
    press()

    expect(await screen.findByText('Link copied.')).toBeInTheDocument()
    expect(writeText).toHaveBeenCalledWith(url)
  })

  it('shows the link when it can be neither shared nor copied', async () => {
    stubNavigator({})
    renderPage()
    press()

    expect(await screen.findByRole('textbox', { name: 'Link to the routine' })).toHaveValue(url)
  })

  it('says that the link leaves out the changes of the user', async () => {
    const library = defaultRoutines.find((routine) => routine.id === 'push-day')
    if (!library) {
      throw new Error('Expected the push-day routine')
    }
    saveLibraryDraft('push-day', createRoutineFromDefault(library, 'en').blocks.slice(1))
    stubNavigator({ share: vi.fn().mockResolvedValue(undefined) })
    renderPage()
    expect(screen.queryByText(originalNote)).not.toBeInTheDocument()
    press()

    expect(await screen.findByText(originalNote)).toBeInTheDocument()
  })
})
