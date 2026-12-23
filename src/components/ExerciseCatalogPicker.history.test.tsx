import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { ExerciseCatalogPicker } from './ExerciseCatalogPicker'

function Editor() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <h1>Editor</h1>
      <button type="button" onClick={() => setOpen(true)}>
        Open catalog
      </button>
      <ExerciseCatalogPicker open={open} onClose={() => setOpen(false)} onSelect={() => {}} />
    </>
  )
}

function Home() {
  const navigate = useNavigate()
  return (
    <button type="button" onClick={() => navigate('/editor')}>
      Go
    </button>
  )
}

async function back() {
  await act(async () => {
    window.history.back()
    await new Promise((resolve) => setTimeout(resolve, 50))
  })
}

afterEach(() => window.history.replaceState(null, '', '/'))

describe('ExerciseCatalogPicker and browser history', () => {
  async function openCatalog() {
    window.history.replaceState(null, '', '/')
    render(
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/editor" element={<Editor />} />
        </Routes>
      </BrowserRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Go' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Open catalog' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  }

  it('closes on Back and leaves the page on the next one', async () => {
    await openCatalog()
    await back()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Editor' })).toBeInTheDocument()

    await back()
    expect(screen.getByRole('button', { name: 'Go' })).toBeInTheDocument()
  })

  it('leaves no history entry behind when closed another way', async () => {
    await openCatalog()
    fireEvent.keyDown(document, { key: 'Escape' })
    await waitFor(() => expect(window.history.state?.exerciseCatalog).toBeUndefined())
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Editor' })).toBeInTheDocument()

    await back()
    expect(screen.getByRole('button', { name: 'Go' })).toBeInTheDocument()
  })
})
