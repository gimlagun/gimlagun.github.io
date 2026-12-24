import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import { TermsPage } from './TermsPage'

describe('TermsPage', () => {
  it.each([
    ['en', 'Terms of service'],
    ['es', 'Condiciones del servicio'],
    ['eu', 'Zerbitzu-baldintzak'],
  ])('has every text in %s', async (language, title) => {
    await act(async () => {
      await i18n.changeLanguage(language)
    })
    const { container } = render(
      <MemoryRouter>
        <TermsPage />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    expect(container).not.toHaveTextContent(/(terms|privacy)\.[a-z]/)
  })
})
