import { fireEvent, render, screen, within } from '@testing-library/react'
import { KundenListe } from './kunden-liste'
import type { KundeInListe } from './kunden.data'

const kunde = (id: string, name: string, ort: string, extra: Partial<KundeInListe> = {}): KundeInListe => ({
  id, name, ort, kundenart: 'unternehmen', ust_idnr: null, pruefungen: [], ...extra,
})

const kunden = [
  kunde('k1', 'Zeta GmbH', 'Köln', {
    ust_idnr: 'DE123456789',
    pruefungen: [{ ust_idnr: 'DE123456789', ergebnis: 'gueltig', grund: null, abgerufen_am: '2026-12-18T10:00:00Z' }],
  }),
  kunde('k2', 'alpha AG', 'München', { ust_idnr: 'DE987654321' }),
  kunde('k3', 'Erika Mustermann', 'Hamburg', { kundenart: 'privatperson' }),
]

const zeilen = () => screen.getAllByRole('row').slice(1)

describe('Kundenliste', () => {
  it('zeigt Name, Ort, Kundenart und Status, nach Name sortiert (AC-1)', () => {
    render(<KundenListe kunden={kunden} />)
    expect(zeilen().map((z) => within(z).getAllByRole('cell')[0].textContent)).toEqual([
      'alpha AG',
      'Erika Mustermann',
      'Zeta GmbH',
    ])
    expect(within(zeilen()[0]).getByText('Noch nicht geprüft')).toBeInTheDocument()
    expect(within(zeilen()[1]).getByText('Privatperson')).toBeInTheDocument()
    expect(within(zeilen()[1]).getByText('Keine')).toBeInTheDocument()
    expect(within(zeilen()[2]).getByText('Gültig')).toBeInTheDocument()
  })

  it('verlinkt jede Zeile auf den Kunden (AC-4)', () => {
    render(<KundenListe kunden={kunden} />)
    expect(screen.getByRole('link', { name: 'Zeta GmbH' })).toHaveAttribute('href', '/kunden/k1')
  })

  it('führt jede Zelle jeder Zeile zum eigenen Kunden, ohne Überlagerung (AC-4, BUG-5)', () => {
    const { container } = render(<KundenListe kunden={kunden} />)
    // Sortiert: alpha AG (k2), Erika Mustermann (k3), Zeta GmbH (k1)
    const erwartet = ['/kunden/k2', '/kunden/k3', '/kunden/k1']
    zeilen().forEach((zeile, index) => {
      for (const zelle of within(zeile).getAllByRole('cell')) {
        const link = zelle.querySelector('a')
        expect(link).toHaveAttribute('href', erwartet[index])
      }
    })
    // Kein Link darf sich über die Zelle hinaus legen und die Zeile als Bezugsrahmen brauchen.
    expect(container.querySelector('a[class*="after:absolute"]')).toBeNull()
    expect(container.querySelector('tr[class*="relative"]')).toBeNull()
    // Für die Tastatur bleibt ein Halt je Zeile: der Namenslink; die übrigen Links sind nur für die Maus.
    expect(container.querySelectorAll('a:not([tabindex="-1"])')).toHaveLength(3)
  })

  it('lässt Ort, Kundenart und Status im Zugriffsbaum, nichts Sichtbares ist verborgen (AC-1, BUG-9)', () => {
    const { container } = render(<KundenListe kunden={kunden} />)
    const namen = (zeile: HTMLElement) => within(zeile).getAllByRole('cell').map((z) => z.textContent)
    expect(namen(zeilen()[2])).toEqual(['Zeta GmbH', 'Köln', 'Unternehmen', 'Gültig'])
    // Über die Rolle, nicht über den Text: getByText sieht aria-hidden nicht.
    expect(within(zeilen()[2]).getByRole('cell', { name: 'Köln' })).toBeInTheDocument()
    expect(within(zeilen()[2]).getByRole('cell', { name: 'Gültig' })).toBeInTheDocument()
    expect(within(zeilen()[1]).getByRole('cell', { name: 'Privatperson' })).toBeInTheDocument()
    // Verborgen darf nur sein, was keinen Text trägt (Symbole).
    const verborgenMitText = [...container.querySelectorAll('[aria-hidden="true"]')].filter((e) => e.textContent?.trim())
    expect(verborgenMitText).toEqual([])
  })

  it('führt den Fokusring der Links nach innen, damit die Zelle ihn nicht abschneidet (BUG-10)', () => {
    const { container } = render(<KundenListe kunden={kunden} />)
    const links = [...container.querySelectorAll('tbody a')]
    expect(links).toHaveLength(12)
    for (const link of links) expect(link.className).toContain('focus-visible:-outline-offset-2!')
  })

  it('filtert beim Tippen nach Name oder Ort, ohne auf Groß- und Kleinschreibung zu achten (AC-3)', () => {
    render(<KundenListe kunden={kunden} />)
    fireEvent.change(screen.getByLabelText('Kunden suchen'), { target: { value: 'HAMBURG' } })
    expect(zeilen()).toHaveLength(1)
    expect(screen.getByText('Erika Mustermann')).toBeInTheDocument()
  })

  it('sagt „Kein Kunde gefunden“, wenn nichts passt (AC-3)', () => {
    render(<KundenListe kunden={kunden} />)
    fireEvent.change(screen.getByLabelText('Kunden suchen'), { target: { value: 'xyz' } })
    expect(screen.getByText('Kein Kunde gefunden.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('zeigt ohne Kunden den leeren Zustand mit „Kunde anlegen“ (AC-2)', () => {
    render(<KundenListe kunden={[]} />)
    expect(screen.getByText('Es sind noch keine Kunden angelegt.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Kunde anlegen' })).toHaveAttribute('href', '/kunden/neu')
    expect(screen.queryByLabelText('Kunden suchen')).not.toBeInTheDocument()
  })
})
