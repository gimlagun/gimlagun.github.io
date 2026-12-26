import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { readSoundEnabled } from '@/lib/sounds'
import { readVoiceEnabled } from '@/lib/voice'
import { useSoundTool } from './useSoundTool'

function Tool() {
  const { label, onClick } = useSoundTool()
  return <button onClick={onClick}>{label}</button>
}

afterEach(() => {
  vi.unstubAllGlobals()
  window.localStorage.clear()
})

const tap = () => fireEvent.click(screen.getByRole('button'))

it('goes through beeps, voice and off when the device can speak', () => {
  vi.stubGlobal('SpeechSynthesisUtterance', class {})
  vi.stubGlobal('speechSynthesis', {
    getVoices: () => [{ lang: 'en-GB', localService: true, default: true }],
    speak: () => {},
    cancel: () => {},
  })
  render(<Tool />)

  expect(screen.getByRole('button')).toHaveTextContent('Sound: beeps')
  tap()
  expect(screen.getByRole('button')).toHaveTextContent('Sound: beeps and voice')
  expect(readVoiceEnabled()).toBe(true)
  tap()
  expect(screen.getByRole('button')).toHaveTextContent('Sound: off')
  expect(readSoundEnabled()).toBe(false)
})

it('never offers a voice the device does not have', () => {
  render(<Tool />)
  tap()
  expect(screen.getByRole('button')).toHaveTextContent('Sound: off')
  tap()
  expect(screen.getByRole('button')).toHaveTextContent('Sound: beeps')
})
