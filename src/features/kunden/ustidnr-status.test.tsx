import { render, screen } from '@testing-library/react'
import { UstIdnrStatus } from './ustidnr-status'

describe('Status-Badge der USt-IdNr.', () => {
  it.each([
    ['gueltig', 'Gültig'],
    ['ungueltig', 'Ungültig'],
    ['nicht_pruefbar', 'Nicht prüfbar'],
    ['noch_nicht_geprueft', 'Noch nicht geprüft'],
    ['keine', 'Keine'],
  ] as const)('zeigt für %s den Text „%s“ (AC-1)', (status, text) => {
    render(<UstIdnrStatus status={status} />)
    expect(screen.getByText(text)).toBeInTheDocument()
  })
})
