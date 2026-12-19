import { render, screen } from '@testing-library/react'
import { Voraussetzungen } from './voraussetzungen'

describe('Karte „Das fehlt noch“ (AC-2)', () => {
  it('nennt die fehlenden Firmendaten und führt zu den Firmendaten', () => {
    render(<Voraussetzungen fehlendeFirmendaten={['Firmenname', 'IBAN']} hatKunden />)
    expect(screen.getByRole('heading', { name: 'Das fehlt noch' })).toBeInTheDocument()
    expect(screen.getByText('Die Firmendaten sind unvollständig. Es fehlen: Firmenname, IBAN.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Zu den Firmendaten' })).toHaveAttribute('href', '/firmendaten')
    expect(screen.queryByRole('link', { name: 'Kunde anlegen' })).not.toBeInTheDocument()
  })

  it('führt ohne Kunden zum Anlegen eines Kunden', () => {
    render(<Voraussetzungen fehlendeFirmendaten={[]} hatKunden={false} />)
    expect(screen.getByText('Es ist noch kein Kunde angelegt.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Kunde anlegen' })).toHaveAttribute('href', '/kunden/neu')
    expect(screen.queryByRole('link', { name: 'Zu den Firmendaten' })).not.toBeInTheDocument()
  })

  it('zeigt beide Zeilen, wenn beides fehlt', () => {
    render(<Voraussetzungen fehlendeFirmendaten={['IBAN']} hatKunden={false} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })
})
