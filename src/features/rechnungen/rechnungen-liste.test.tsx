import { render, screen, within } from '@testing-library/react'
import { RechnungenListe } from './rechnungen-liste'
import type { RechnungInListe } from './rechnung.rules'

const LANGER_NAME = 'Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft'

// Reihenfolge wie von der Datenschicht (zuletzt geschrieben zuerst): absichtlich weder nach Nummer noch nach
// Datum geordnet, damit ein Sortieren in der Komponente auffiele. Der Name stammt aus der Kopie auf der Rechnung.
const rechnungen: RechnungInListe[] = [
  { id: 'r3', rechnungsnummer: '20260003', empfaenger_name: 'Zeta GmbH', rechnungsdatum: '2026-12-18', bruttosumme: '1234.5' },
  { id: 'r1', rechnungsnummer: '20250001', empfaenger_name: LANGER_NAME, rechnungsdatum: '2025-12-31', bruttosumme: '0.07' },
  { id: 'r2', rechnungsnummer: '20260002', empfaenger_name: 'Erika Mustermann', rechnungsdatum: '2026-01-05', bruttosumme: '1000000.00' },
]

const zeilen = () => screen.getAllByRole('row').slice(1)
const zellen = (zeile: HTMLElement) => within(zeile).getAllByRole('cell')

describe('Rechnungsliste', () => {
  it('zeigt Nummer, Kunde, Datum und Brutto in der übergebenen Reihenfolge, deutsch formatiert (AC-1)', () => {
    render(<RechnungenListe rechnungen={rechnungen} gekuerzt={false} />)
    expect(screen.getAllByRole('columnheader').map((kopf) => kopf.textContent)).toEqual([
      'Rechnungsnummer',
      'Kunde',
      'Rechnungsdatum',
      'Brutto',
    ])
    // Vor dem €-Zeichen steht ein geschütztes Leerzeichen ( ).
    expect(zeilen().map((zeile) => zellen(zeile).map((zelle) => zelle.textContent))).toEqual([
      ['20260003', 'Zeta GmbH', '18.12.2026', '1.234,50 €'],
      ['20250001', LANGER_NAME, '31.12.2025', '0,07 €'],
      ['20260002', 'Erika Mustermann', '05.01.2026', '1.000.000,00 €'],
    ])
  })

  it('setzt die Nummer in Mono und den Betrag rechtsbündig mit gleich breiten Ziffern (AC-1)', () => {
    render(<RechnungenListe rechnungen={rechnungen} gekuerzt={false} />)
    expect(screen.getByRole('columnheader', { name: 'Brutto' })).toHaveClass('text-right')
    const [nummer, , , brutto] = zellen(zeilen()[0])
    expect(nummer).toHaveClass('font-mono')
    expect(brutto).toHaveClass('text-right', 'tabular-nums')
  })

  it('führt jede Zelle jeder Zeile zur eigenen Rechnung, ohne Überlagerung (AC-1)', () => {
    const { container } = render(<RechnungenListe rechnungen={rechnungen} gekuerzt={false} />)
    const erwartet = ['/rechnungen/r3', '/rechnungen/r1', '/rechnungen/r2']
    zeilen().forEach((zeile, index) => {
      for (const zelle of zellen(zeile)) {
        expect(zelle.querySelector('a')).toHaveAttribute('href', erwartet[index])
      }
    })
    // Kein Link darf sich über die Zelle hinaus legen und die Zeile als Bezugsrahmen brauchen (Safari).
    expect(container.querySelector('a[class*="after:absolute"]')).toBeNull()
    expect(container.querySelector('tr[class*="relative"]')).toBeNull()
  })

  it('lässt je Zeile genau einen Link in der Tab-Reihenfolge: die Rechnungsnummer (AC-1)', () => {
    render(<RechnungenListe rechnungen={rechnungen} gekuerzt={false} />)
    const erreichbar = zeilen().map((zeile) =>
      within(zeile)
        .getAllByRole('link')
        .filter((link) => link.getAttribute('tabindex') !== '-1')
        .map((link) => link.textContent),
    )
    expect(erreichbar).toEqual([['20260003'], ['20250001'], ['20260002']])
    expect(screen.getByRole('link', { name: '20250001' })).toHaveAttribute('href', '/rechnungen/r1')
  })

  it('lässt Kunde, Datum und Betrag im Zugriffsbaum, nichts Sichtbares ist verborgen (AC-1)', () => {
    const { container } = render(<RechnungenListe rechnungen={rechnungen} gekuerzt={false} />)
    // Über die Rolle, nicht über den Text: getByText sieht aria-hidden nicht.
    expect(within(zeilen()[2]).getByRole('cell', { name: 'Erika Mustermann' })).toBeInTheDocument()
    expect(within(zeilen()[2]).getByRole('cell', { name: '05.01.2026' })).toBeInTheDocument()
    expect(within(zeilen()[2]).getByRole('cell', { name: '1.000.000,00 €' })).toBeInTheDocument()
    const verborgenMitText = [...container.querySelectorAll('[aria-hidden="true"]')].filter((e) => e.textContent?.trim())
    expect(verborgenMitText).toEqual([])
  })

  it('führt den Fokusring der Links nach innen, damit die Zelle ihn nicht abschneidet', () => {
    const { container } = render(<RechnungenListe rechnungen={rechnungen} gekuerzt={false} />)
    const links = [...container.querySelectorAll('tbody a')]
    expect(links).toHaveLength(12)
    for (const link of links) expect(link.className).toContain('focus-visible:-outline-offset-2!')
  })

  it('kürzt einen langen Namen ohne Leerzeichen und zeigt ihn vollständig im Tooltip (EC-8)', () => {
    render(<RechnungenListe rechnungen={rechnungen} gekuerzt={false} />)
    const kunde = zellen(zeilen()[1])[1]
    expect(kunde).toHaveClass('truncate', 'max-w-64')
    const link = within(kunde).getByRole('link')
    expect(link).toHaveClass('truncate')
    expect(link).toHaveAttribute('title', LANGER_NAME)
    expect(link).toHaveTextContent(LANGER_NAME)
  })

  it('nennt die Kürzung auf 500 nur, wenn die Datenschicht gekürzt hat (AC-1)', () => {
    const { rerender } = render(<RechnungenListe rechnungen={rechnungen} gekuerzt={false} />)
    expect(screen.queryByText('Es werden die neuesten 500 Rechnungen angezeigt.')).not.toBeInTheDocument()
    rerender(<RechnungenListe rechnungen={rechnungen} gekuerzt />)
    expect(screen.getByText('Es werden die neuesten 500 Rechnungen angezeigt.')).toBeInTheDocument()
    // Die Komponente kürzt nicht selbst: Alle übergebenen Rechnungen bleiben in der Tabelle.
    expect(zeilen()).toHaveLength(3)
  })

  it('zeigt ohne Rechnungen den leeren Zustand mit „Rechnung schreiben“ und ohne Tabelle (AC-1)', () => {
    render(<RechnungenListe rechnungen={[]} gekuerzt={false} />)
    expect(screen.getByText('Es sind noch keine Rechnungen geschrieben.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Rechnung schreiben' })).toHaveAttribute('href', '/rechnungen/neu')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByText('Es werden die neuesten 500 Rechnungen angezeigt.')).not.toBeInTheDocument()
  })
})
