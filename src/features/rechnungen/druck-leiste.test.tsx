import { fireEvent, render, screen } from '@testing-library/react'
import { DruckLeiste } from './druck-leiste'

const ID = '0b7a3c2e-8c0e-4a55-9f0e-0a9d3f6b2c11'

describe('Druck-Leiste (AC-10)', () => {
  it('führt zurück zur Rechnung', () => {
    render(<DruckLeiste rechnungId={ID} />)
    expect(screen.getByRole('link', { name: 'Zurück zur Rechnung' })).toHaveAttribute('href', `/rechnungen/${ID}`)
  })

  it('öffnet beim Klick auf „Drucken“ den Druckdialog des Browsers, nicht von selbst', () => {
    const drucken = vi.spyOn(window, 'print').mockImplementation(() => {})
    render(<DruckLeiste rechnungId={ID} />)
    expect(drucken).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Drucken' }))
    expect(drucken).toHaveBeenCalledTimes(1)
    drucken.mockRestore()
  })

  it('steht nicht auf dem Papier', () => {
    render(<DruckLeiste rechnungId={ID} />)
    expect(screen.getByTestId('druck-leiste')).toHaveClass('print:hidden')
  })
})
