import { fireEvent, render, screen } from '@testing-library/react'
import Fehler from './error'

describe('Fehleranzeige im Rahmen', () => {
  it('lädt mit „Erneut versuchen“ die Server-Daten neu, statt nur den Fehlerzustand zurückzusetzen (EC-4)', () => {
    const reset = vi.fn()
    const retry = vi.fn()
    render(<Fehler reset={reset} retry={retry} />)
    fireEvent.click(screen.getByRole('button', { name: 'Erneut versuchen' }))
    expect(retry).toHaveBeenCalledTimes(1)
    expect(reset).not.toHaveBeenCalled()
  })

  it('fällt ohne „retry“ auf „reset“ zurück (EC-4)', () => {
    const reset = vi.fn()
    render(<Fehler reset={reset} />)
    fireEvent.click(screen.getByRole('button', { name: 'Erneut versuchen' }))
    expect(reset).toHaveBeenCalledTimes(1)
  })
})
