import { render, screen, within } from '@testing-library/react'
import { RechnungDokument } from './rechnung-dokument'
import type { Rechnung } from './rechnung.rules'

// Zahlen kommen wie aus der Datenbank als Text mit Punkt. Erwartete Beträge enthalten das geschützte
// Leerzeichen ( ) vor dem €-Zeichen, so wie die Anzeige sie setzt.
function rechnungMit(abweichungen: Partial<Rechnung> = {}): Rechnung {
  return {
    id: '7f0c6a52-2d8e-4d4f-9a51-3c1a0b7e9d10',
    rechnungsnummer: '20260001',
    rechnungsdatum: '2026-12-18',
    leistungsdatum: '2026-12-15',
    zahlungsziel: 14,
    faellig_am: '2027-01-01',
    aussteller_firmenname: 'ARIES Büroservice',
    aussteller_strasse: 'Hauptstraße 1',
    aussteller_plz: '10115',
    aussteller_ort: 'Berlin',
    aussteller_land: 'DE',
    aussteller_steuernummer: '12/345/67890',
    aussteller_ust_idnr: 'DE123456789',
    aussteller_iban: 'DE89370400440532013000',
    aussteller_bic: 'COBADEFFXXX',
    aussteller_bankname: 'Commerzbank',
    aussteller_telefon: '030 1234567',
    aussteller_kontakt_email: 'info@aries.example',
    aussteller_fusszeile: 'Geschäftsführung: Eric Muster\nAmtsgericht Berlin HRB 12345',
    empfaenger_name: 'Muster GmbH',
    empfaenger_strasse: 'Ringstraße 5',
    empfaenger_plz: '80331',
    empfaenger_ort: 'München',
    empfaenger_land: 'DE',
    empfaenger_ust_idnr: 'DE987654321',
    nettosumme: '1901.75',
    umsatzsteuer: '355.33',
    bruttosumme: '2257.08',
    positionen: [
      {
        positionsnummer: 1,
        beschreibung: 'Beratung',
        menge: '1.500',
        einheit: 'Std.',
        einzelpreis: '1234.50',
        steuersatz: 19,
        summe_netto: '1851.75',
      },
      {
        positionsnummer: 2,
        beschreibung: 'Fachbuch',
        menge: '2.000',
        einheit: 'Stück',
        einzelpreis: '25.00',
        steuersatz: 7,
        summe_netto: '50.00',
      },
    ],
    steuern: [
      { steuersatz: 19, nettobetrag: '1851.75', steuerbetrag: '351.83' },
      { steuersatz: 7, nettobetrag: '50.00', steuerbetrag: '3.50' },
    ],
    ...abweichungen,
  }
}

function zeigen(abweichungen: Partial<Rechnung> = {}) {
  return render(<RechnungDokument rechnung={rechnungMit(abweichungen)} />)
}

// Die Zeilen eines Anschriftenblocks, genau wie sie dastehen; leere Zeilen fielen hier auf.
function zeilen(name: string): (string | null)[] {
  return Array.from(screen.getByRole('group', { name }).children).map((zeile) => zeile.textContent)
}

// Alle Begriff-Wert-Paare des Dokuments in ihrer Reihenfolge, mit exaktem Text.
function angaben(): [string | null, string | null][] {
  return Array.from(document.querySelectorAll('dt')).map((begriff) => [
    begriff.textContent,
    begriff.nextElementSibling?.textContent ?? null,
  ])
}

describe('Rechnungsdokument', () => {
  it('ist ein Dokument mit der Rechnungsnummer als Namen und „Rechnung“ als Überschrift', () => {
    zeigen()
    const dokument = screen.getByRole('article', { name: 'Rechnung 20260001' })
    expect(within(dokument).getByRole('heading', { level: 2, name: 'Rechnung' })).toBeInTheDocument()
  })

  it('zeigt den Rechnungssteller mit allen eingetragenen Angaben (AC-8, AC-10)', () => {
    zeigen()
    expect(zeilen('Rechnungssteller')).toEqual([
      'ARIES Büroservice',
      'Hauptstraße 1',
      '10115 Berlin',
      'Steuernummer: 12/345/67890',
      'USt-IdNr.: DE123456789',
      'Telefon: 030 1234567',
      'E-Mail: info@aries.example',
    ])
  })

  it('zeigt den Empfänger mit Name, Anschrift und USt-IdNr. (AC-8, AC-10)', () => {
    zeigen()
    expect(zeilen('Empfänger')).toEqual(['Muster GmbH', 'Ringstraße 5', '80331 München', 'USt-IdNr.: DE987654321'])
  })

  it('zeigt Rechnungsnummer, Rechnungsdatum, Leistungsdatum und Fälligkeit im deutschen Datumsformat (AC-10)', () => {
    zeigen()
    expect(angaben().slice(0, 4)).toEqual([
      ['Rechnungsnummer', '20260001'],
      ['Rechnungsdatum', '18.12.2026'],
      ['Leistungsdatum', '15.12.2026'],
      ['Fällig am', '01.01.2027'],
    ])
  })

  it('hat eine Positionstabelle mit sieben Spaltenköpfen in fester Reihenfolge (AC-10)', () => {
    zeigen()
    const koepfe = within(screen.getByRole('table')).getAllByRole('columnheader')
    expect(koepfe.map((kopf) => kopf.textContent)).toEqual([
      'Pos.',
      'Beschreibung',
      'Menge',
      'Einheit',
      'Einzelpreis',
      'USt.',
      'Summe netto',
    ])
  })

  it('zeigt die Positionen mit deutsch formatierten Mengen, Preisen und Sätzen (AC-10)', () => {
    zeigen()
    const [, ...positionen] = within(screen.getByRole('table')).getAllByRole('row')
    expect(positionen.map((zeile) => within(zeile).getAllByRole('cell').map((zelle) => zelle.textContent))).toEqual([
      ['1', 'Beratung', '1,5', 'Std.', '1.234,50 €', '19 %', '1.851,75 €'],
      ['2', 'Fachbuch', '2', 'Stück', '25,00 €', '7 %', '50,00 €'],
    ])
  })

  it('legt die Positionstabelle in einen per Tastatur erreichbaren Rollbereich', () => {
    zeigen()
    const bereich = screen.getByRole('region', { name: 'Positionen' })
    expect(bereich).toHaveAttribute('tabindex', '0')
    expect(within(bereich).getByRole('table')).toBeInTheDocument()
  })

  it('zeigt Nettosumme, Umsatzsteuer je Satz und Bruttosumme (AC-10)', () => {
    zeigen()
    expect(angaben().slice(4, 8)).toEqual([
      ['Nettosumme', '1.901,75 €'],
      ['Umsatzsteuer 19 % auf 1.851,75 €', '351,83 €'],
      ['Umsatzsteuer 7 % auf 50,00 €', '3,50 €'],
      ['Bruttosumme', '2.257,08 €'],
    ])
  })

  it('zeigt die Bankverbindung mit der IBAN in Vierergruppen (AC-10)', () => {
    zeigen()
    expect(screen.getByRole('heading', { level: 3, name: 'Bankverbindung' })).toBeInTheDocument()
    expect(angaben().slice(8)).toEqual([
      ['IBAN', 'DE89 3704 0044 0532 0130 00'],
      ['BIC', 'COBADEFFXXX'],
      ['Bank', 'Commerzbank'],
    ])
  })

  it('zeigt die Fußzeile mit erhaltenem Zeilenumbruch am Ende des Dokuments (AC-10)', () => {
    zeigen()
    const fusszeile = screen.getByText(/Geschäftsführung: Eric Muster/)
    expect(fusszeile.textContent).toBe('Geschäftsführung: Eric Muster\nAmtsgericht Berlin HRB 12345')
    expect(fusszeile).toHaveClass('whitespace-pre-line')
    expect(screen.getByRole('article').lastElementChild).toBe(fusszeile)
  })

  it('zeigt beim Empfänger ohne USt-IdNr. keine leere USt-IdNr.-Zeile (EC-9)', () => {
    zeigen({ empfaenger_name: 'Erika Mustermann', empfaenger_ust_idnr: null })
    expect(zeilen('Empfänger')).toEqual(['Erika Mustermann', 'Ringstraße 5', '80331 München'])
    expect(within(screen.getByRole('group', { name: 'Empfänger' })).queryByText(/USt-IdNr/)).not.toBeInTheDocument()
  })

  it('lässt fehlende freiwillige Angaben samt Beschriftung weg', () => {
    zeigen({
      aussteller_steuernummer: null,
      aussteller_telefon: null,
      aussteller_kontakt_email: null,
      aussteller_bic: null,
      aussteller_bankname: null,
      aussteller_fusszeile: null,
    })
    expect(zeilen('Rechnungssteller')).toEqual([
      'ARIES Büroservice',
      'Hauptstraße 1',
      '10115 Berlin',
      'USt-IdNr.: DE123456789',
    ])
    expect(angaben().slice(8)).toEqual([['IBAN', 'DE89 3704 0044 0532 0130 00']])
    expect(screen.queryByText(/Steuernummer|Telefon|E-Mail|BIC|Bank$/)).not.toBeInTheDocument()
    expect(document.querySelector('footer')).toBeNull()
    expect(screen.getByRole('article').lastElementChild).toHaveTextContent('Bankverbindung')
  })

  it('zeigt beim Rechnungssteller nur die Steuernummer, wenn keine USt-IdNr. eingetragen ist', () => {
    zeigen({ aussteller_ust_idnr: null })
    const steller = screen.getByRole('group', { name: 'Rechnungssteller' })
    expect(within(steller).getByText('Steuernummer:', { exact: false })).toHaveTextContent('Steuernummer: 12/345/67890')
    expect(within(steller).queryByText(/USt-IdNr/)).not.toBeInTheDocument()
  })

  it('nennt das Land nicht bei Anschriften in Deutschland', () => {
    zeigen()
    expect(screen.queryByText('Deutschland')).not.toBeInTheDocument()
  })

  it('nennt das Land mit Namen bei Anschriften außerhalb Deutschlands', () => {
    zeigen({ aussteller_land: 'CH', empfaenger_land: 'AT', empfaenger_ust_idnr: 'ATU12345678' })
    expect(zeilen('Rechnungssteller')).toContain('Schweiz')
    expect(zeilen('Empfänger')).toEqual([
      'Muster GmbH',
      'Ringstraße 5',
      '80331 München',
      'Österreich',
      'USt-IdNr.: ATU12345678',
    ])
  })

  it('zeigt sehr lange Texte ohne Leerzeichen vollständig (EC-8)', () => {
    const lang = 'X'.repeat(200)
    zeigen({
      empfaenger_name: lang.slice(0, 100),
      positionen: [{ ...rechnungMit().positionen[0], beschreibung: lang }],
    })
    expect(within(screen.getByRole('table')).getByText(lang)).toBeInTheDocument()
    expect(zeilen('Empfänger')[0]).toBe(lang.slice(0, 100))
  })
})
