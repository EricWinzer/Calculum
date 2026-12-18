import {
  aktuellerStatus,
  filtereKunden,
  fuersFormular,
  LEERER_KUNDE,
  neuesteZuerst,
  pruefungNoetig,
  sortiereKunden,
  zeitpunktAnzeige,
  type Pruefung,
} from './kunden.rules'

const pruefung = (nummer: string, ergebnis: Pruefung['ergebnis'], zeit: string): Pruefung => ({
  ust_idnr: nummer,
  ergebnis,
  grund: ergebnis === 'nicht_pruefbar' ? 'zeitueberschreitung' : null,
  abgerufen_am: zeit,
})

describe('aktuellerStatus', () => {
  it('ist „keine“ ohne Nummer, auch wenn es einen Verlauf gibt (AC-20)', () => {
    expect(aktuellerStatus(null, [pruefung('DE123456789', 'gueltig', '2026-12-18T10:00:00Z')]).status).toBe('keine')
  })
  it('ist „noch nicht geprüft“, wenn es zur Nummer keine Prüfung gibt (AC-20, AC-21)', () => {
    expect(aktuellerStatus('DE123456789', []).status).toBe('noch_nicht_geprueft')
  })
  it('nimmt das Ergebnis der neuesten Prüfung (AC-16)', () => {
    const verlauf = [
      pruefung('DE123456789', 'nicht_pruefbar', '2026-12-18T10:00:00Z'),
      pruefung('DE123456789', 'gueltig', '2026-12-18T11:00:00Z'),
    ]
    expect(aktuellerStatus('DE123456789', verlauf).status).toBe('gueltig')
    expect(aktuellerStatus('DE123456789', verlauf).pruefung?.abgerufen_am).toBe('2026-12-18T11:00:00Z')
  })
  it('lässt Prüfungen zu einer anderen Nummer außer Acht (AC-20, EC-4)', () => {
    const verlauf = [pruefung('DE123456789', 'gueltig', '2026-12-18T10:00:00Z')]
    expect(aktuellerStatus('DE987654321', verlauf).status).toBe('noch_nicht_geprueft')
  })
})

describe('pruefungNoetig', () => {
  it('prüft bei neuer oder geänderter Nummer (AC-15, AC-20)', () => {
    expect(pruefungNoetig(null, 'DE123456789')).toBe(true)
    expect(pruefungNoetig('DE123456789', 'DE987654321')).toBe(true)
  })
  it('prüft nicht bei gleicher oder gelöschter Nummer', () => {
    expect(pruefungNoetig('DE123456789', 'DE123456789')).toBe(false)
    expect(pruefungNoetig('DE123456789', null)).toBe(false)
    expect(pruefungNoetig(null, null)).toBe(false)
  })
})

describe('Liste', () => {
  const kunden = [
    { name: 'Zeta GmbH', ort: 'Köln' },
    { name: 'Ärztehaus Nord', ort: 'Hamburg' },
    { name: 'alpha AG', ort: 'München' },
  ]
  it('sortiert nach Name mit deutscher Regel, ohne die Eingabe zu ändern (AC-1)', () => {
    expect(sortiereKunden(kunden).map((k) => k.name)).toEqual(['alpha AG', 'Ärztehaus Nord', 'Zeta GmbH'])
    expect(kunden[0].name).toBe('Zeta GmbH')
  })
  it('sucht in Name und Ort ohne Rücksicht auf Groß- und Kleinschreibung (AC-3)', () => {
    expect(filtereKunden(kunden, 'ALPHA').map((k) => k.name)).toEqual(['alpha AG'])
    expect(filtereKunden(kunden, 'köln').map((k) => k.name)).toEqual(['Zeta GmbH'])
    expect(filtereKunden(kunden, 'xyz')).toEqual([])
  })
  it('zeigt bei leerem Suchtext alle (AC-3)', () => {
    expect(filtereKunden(kunden, '  ')).toHaveLength(3)
  })
})

describe('Verlauf', () => {
  it('zeigt die neueste Prüfung oben (AC-22)', () => {
    const verlauf = [
      pruefung('DE123456789', 'gueltig', '2026-12-18T10:00:00Z'),
      pruefung('DE123456789', 'ungueltig', '2026-12-18T12:00:00Z'),
    ]
    expect(neuesteZuerst(verlauf).map((p) => p.ergebnis)).toEqual(['ungueltig', 'gueltig'])
  })
  it('zeigt den Zeitpunkt in deutscher Zeit (AC-22)', () => {
    expect(zeitpunktAnzeige('2026-12-18T13:32:00Z')).toBe('18.12.2026, 14:32 Uhr')
    expect(zeitpunktAnzeige('2026-07-01T12:05:00Z')).toBe('01.07.2026, 14:05 Uhr')
  })

  it('füllt das Formular aus dem gespeicherten Kunden, fehlende Angaben leer', () => {
    expect(
      fuersFormular({
        kundenart: 'privatperson',
        name: 'Erika Mustermann',
        strasse: 'Weg 1',
        plz: '50667',
        ort: 'Köln',
        land: 'DE',
        ust_idnr: null,
        email: null,
      }),
    ).toEqual({
      kundenart: 'privatperson',
      name: 'Erika Mustermann',
      strasse: 'Weg 1',
      plz: '50667',
      ort: 'Köln',
      land: 'DE',
      ust_idnr: '',
      email: '',
    })
  })
  it('schlägt beim Anlegen ein Unternehmen in Deutschland vor (AC-6)', () => {
    expect(LEERER_KUNDE.kundenart).toBe('unternehmen')
    expect(LEERER_KUNDE.land).toBe('DE')
  })
})
