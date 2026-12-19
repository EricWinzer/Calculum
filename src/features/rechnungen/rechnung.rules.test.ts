import {
  BRUTTO_MAX,
  bruttoZuGross,
  centAusDb,
  datumAnzeige,
  datumGueltig,
  euroAnzeige,
  faelligAm,
  firmendatenMeldung,
  heuteInBerlin,
  MELDUNG,
  MENGE_MAX,
  mengeAnzeige,
  mengeFuerDb,
  mengeLesen,
  POSITIONEN_MAX,
  PREIS_MAX,
  preisFuerDb,
  preisLesen,
  STEUERSAETZE,
  steuerAusNetto,
  steuersatzAnzeige,
  summenAusEingabe,
  summenBerechnen,
  tausendstelAusDb,
  ZAHLUNGSZIEL_MAX,
  zeilensumme,
  type PositionWerte,
  type Steuersatz,
} from './rechnung.rules'

// Kurzschreibweise: Zahlen im Test als bigint, ohne n-Literale (target ES2017).
const b = (wert: number | string) => BigInt(wert)
const position = (menge: number, preis: number, steuersatz: Steuersatz): PositionWerte => ({
  menge: b(menge),
  preis: b(preis),
  steuersatz,
})
const NBSP = ' '

describe('Grenzen und Steuersätze', () => {
  it('kennt die Sätze 19, 7 und 0 in dieser Reihenfolge', () => {
    expect(STEUERSAETZE).toEqual([19, 7, 0])
  })
  it('legt die Grenzen aus EC-7 fest', () => {
    expect(MENGE_MAX).toBe(b(99999999))
    expect(PREIS_MAX).toBe(b(99999999))
    expect(BRUTTO_MAX).toBe(b(9999999999))
    expect(POSITIONEN_MAX).toBe(50)
    expect(ZAHLUNGSZIEL_MAX).toBe(90)
  })
})

describe('Rechenvektoren aus dem Design', () => {
  it('Menge 0,5 × 0,01 € = 0,005 ergibt 0,01 € (EC-6)', () => {
    expect(zeilensumme(b(500), b(1))).toBe(b(1))
  })
  it('zehn Positionen zu je 0,03 € bei 19 %: Steuer aus der Summe 0,06 €, nicht 10 × 0,01 €', () => {
    const positionen = Array.from({ length: 10 }, () => position(1000, 3, 19))
    expect(summenBerechnen(positionen)).toEqual({
      netto: b(30),
      steuern: [{ steuersatz: 19, netto: b(30), steuer: b(6) }],
      umsatzsteuer: b(6),
      brutto: b(36),
    })
  })
  it('Menge 0,335 × 3,00 € = 1,005 ergibt 1,01 €', () => {
    expect(zeilensumme(b(335), b(300))).toBe(b(101))
  })
  it('Höchstmenge × Höchstpreis rechnet exakt über 99 Milliarden und ist zu groß (EC-7)', () => {
    // 99.999,999 × 999.999,99 € = 99.999.998.000,00001 €; das Zwischenprodukt liegt über Number.MAX_SAFE_INTEGER
    expect(zeilensumme(b(99999999), b(99999999))).toBe(b('9999999800000'))
    expect(bruttoZuGross(summenBerechnen([position(99999999, 99999999, 19)]))).toBe(true)
  })
  it('genau 99.999.999,99 € Brutto ist erlaubt, ein Cent mehr nicht (EC-7)', () => {
    const genau = summenBerechnen([position(100000, 99999999, 0), position(1000, 99, 0)])
    expect(genau.brutto).toBe(b(9999999999))
    expect(bruttoZuGross(genau)).toBe(false)
    const einCentMehr = summenBerechnen([position(100000, 99999999, 0), position(1000, 100, 0)])
    expect(einCentMehr.brutto).toBe(b(10000000000))
    expect(bruttoZuGross(einCentMehr)).toBe(true)
  })
})

describe('zeilensumme', () => {
  it('rundet unter einem halben Cent ab', () => {
    // 0,004 € → 0,00 €
    expect(zeilensumme(b(400), b(1))).toBe(b(0))
  })
  it('rechnet glatte Beträge ohne Rundung', () => {
    // 1,5 × 19,90 € = 29,85 €
    expect(zeilensumme(b(1500), b(1990))).toBe(b(2985))
  })
})

describe('steuerAusNetto', () => {
  it('rundet einen halben Cent auf: 7 % von 0,50 € = 0,035 € → 0,04 €', () => {
    expect(steuerAusNetto(b(50), 7)).toBe(b(4))
  })
  it('rundet darunter ab: 19 % von 0,01 € = 0,0019 € → 0,00 €', () => {
    expect(steuerAusNetto(b(1), 19)).toBe(b(0))
  })
  it('ist bei 0 % immer 0', () => {
    expect(steuerAusNetto(b(99999999), 0)).toBe(b(0))
  })
})

describe('summenBerechnen', () => {
  it('teilt gemischte Sätze auf, in der Reihenfolge 19, 7, 0', () => {
    const summen = summenBerechnen([
      position(1000, 499, 0), // 4,99 €
      position(1500, 333, 7), // 1,5 × 3,33 € = 4,995 € → 5,00 €
      position(2000, 1000, 19), // 2 × 10,00 € = 20,00 €
    ])
    expect(summen).toEqual({
      netto: b(2999),
      steuern: [
        { steuersatz: 19, netto: b(2000), steuer: b(380) },
        { steuersatz: 7, netto: b(500), steuer: b(35) },
        { steuersatz: 0, netto: b(499), steuer: b(0) },
      ],
      umsatzsteuer: b(415),
      brutto: b(3414),
    })
  })
  it('führt nur vorkommende Sätze auf', () => {
    expect(summenBerechnen([position(1000, 1000, 7)]).steuern).toEqual([
      { steuersatz: 7, netto: b(1000), steuer: b(70) },
    ])
  })
  it('ergibt für eine leere Liste überall 0', () => {
    expect(summenBerechnen([])).toEqual({ netto: b(0), steuern: [], umsatzsteuer: b(0), brutto: b(0) })
  })
})

describe('summenAusEingabe (Vorschau beim Tippen)', () => {
  it('liest Komma-Werte aus dem Formular und rechnet wie summenBerechnen (AC-5)', () => {
    expect(
      summenAusEingabe([
        { menge: '1,5', einzelpreis: '19,90', steuersatz: '19' },
        { menge: ' 2 ', einzelpreis: '10', steuersatz: '7' },
      ]),
    ).toEqual({
      netto: b(4985),
      steuern: [
        { steuersatz: 19, netto: b(2985), steuer: b(567) },
        { steuersatz: 7, netto: b(2000), steuer: b(140) },
      ],
      umsatzsteuer: b(707),
      brutto: b(5692),
    })
  })
  it('zählt unlesbare Mengen und Preise als 0, ein unbekannter Satz gilt als 19 %', () => {
    expect(
      summenAusEingabe([
        { menge: '1.5', einzelpreis: '10', steuersatz: '7' },
        { menge: '2', einzelpreis: 'abc', steuersatz: '0' },
        { menge: '1', einzelpreis: '1', steuersatz: '' },
      ]),
    ).toEqual({
      netto: b(100),
      steuern: [
        { steuersatz: 19, netto: b(100), steuer: b(19) },
        { steuersatz: 7, netto: b(0), steuer: b(0) },
        { steuersatz: 0, netto: b(0), steuer: b(0) },
      ],
      umsatzsteuer: b(19),
      brutto: b(119),
    })
  })
})

describe('mengeLesen', () => {
  it.each([
    ['1,5', 1500],
    ['2', 2000],
    ['0,001', 1],
    ['0', 0],
    ['1,25', 1250],
    ['99999,999', 99999999],
    ['  1,5  ', 1500],
  ])('liest „%s“ als %i Tausendstel', (text, erwartet) => {
    expect(mengeLesen(text)).toBe(b(erwartet))
  })
  it.each(['1.5', '1.234,5', '1.234', '-1', '+1', '1,2345', '', '   ', 'abc', '1 5', ',5', '5,', '1,5 kg'])(
    'lehnt „%s“ ab',
    (text) => {
      expect(mengeLesen(text)).toBeNull()
    },
  )
})

describe('preisLesen', () => {
  it.each([
    ['19,9', 1990],
    ['19,90', 1990],
    ['0', 0],
    ['0,05', 5],
    ['999999,99', 99999999],
    [' 19,90 ', 1990],
  ])('liest „%s“ als %i Cent', (text, erwartet) => {
    expect(preisLesen(text)).toBe(b(erwartet))
  })
  it.each(['19.90', '1.234,56', '1,999', '-5', '+5', '', 'zehn', '5,', ',5', '1 000'])('lehnt „%s“ ab', (text) => {
    expect(preisLesen(text)).toBeNull()
  })
})

describe('Format für die Datenbank', () => {
  it('schreibt Mengen mit Punkt und drei Nachkommastellen', () => {
    expect(mengeFuerDb(b(1500))).toBe('1.500')
    expect(mengeFuerDb(b(1))).toBe('0.001')
    expect(mengeFuerDb(b(0))).toBe('0.000')
    expect(mengeFuerDb(b(99999999))).toBe('99999.999')
  })
  it('schreibt Preise mit Punkt und zwei Nachkommastellen', () => {
    expect(preisFuerDb(b(1990))).toBe('19.90')
    expect(preisFuerDb(b(5))).toBe('0.05')
    expect(preisFuerDb(b(0))).toBe('0.00')
    expect(preisFuerDb(b(99999999))).toBe('999999.99')
  })
  it('liest Cent mit fehlenden, kürzeren oder mit Nullen verlängerten Nachkommastellen', () => {
    expect(centAusDb('1234.5')).toBe(b(123450))
    expect(centAusDb('3')).toBe(b(300))
    expect(centAusDb('3.50')).toBe(b(350))
    expect(centAusDb('3.500')).toBe(b(350))
    expect(centAusDb('0.05')).toBe(b(5))
    expect(centAusDb('99999999.99')).toBe(b(9999999999))
  })
  it('liest Tausendstel ebenso', () => {
    expect(tausendstelAusDb('1.5')).toBe(b(1500))
    expect(tausendstelAusDb('3')).toBe(b(3000))
    expect(tausendstelAusDb('0.001')).toBe(b(1))
    expect(tausendstelAusDb('2.5000')).toBe(b(2500))
  })
  it('kommt beim Hin- und Rückweg auf denselben Wert', () => {
    expect(tausendstelAusDb(mengeFuerDb(b(1234567)))).toBe(b(1234567))
    expect(tausendstelAusDb(mengeFuerDb(b(1)))).toBe(b(1))
    expect(centAusDb(preisFuerDb(b(99999999)))).toBe(b(99999999))
    expect(centAusDb(preisFuerDb(b(5)))).toBe(b(5))
  })
  it('wirft bei Stellen, die abgeschnitten würden, und bei unlesbarem Text', () => {
    expect(() => centAusDb('1.005')).toThrow()
    expect(() => tausendstelAusDb('0.0001')).toThrow()
    expect(() => centAusDb('abc')).toThrow()
    expect(() => centAusDb('')).toThrow()
  })
})

describe('Anzeige', () => {
  it('zeigt Euro mit Tausenderpunkten, Komma und geschütztem Leerzeichen vor €', () => {
    expect(euroAnzeige(b(123456))).toBe(`1.234,56${NBSP}€`)
    expect(euroAnzeige(b(0))).toBe(`0,00${NBSP}€`)
    expect(euroAnzeige(b(5))).toBe(`0,05${NBSP}€`)
    expect(euroAnzeige(b(100))).toBe(`1,00${NBSP}€`)
    expect(euroAnzeige(b(99999999))).toBe(`999.999,99${NBSP}€`)
    expect(euroAnzeige(b(999999999999))).toBe(`9.999.999.999,99${NBSP}€`)
  })
  it('zeigt Mengen ohne überflüssige Nullen', () => {
    expect(mengeAnzeige(b(1500))).toBe('1,5')
    expect(mengeAnzeige(b(2000))).toBe('2')
    expect(mengeAnzeige(b(1250))).toBe('1,25')
    expect(mengeAnzeige(b(1))).toBe('0,001')
    expect(mengeAnzeige(b(1234567))).toBe('1.234,567')
    expect(mengeAnzeige(b(1000000))).toBe('1.000')
    expect(mengeAnzeige(b(99999999))).toBe('99.999,999')
  })
  it('zeigt Steuersätze mit Prozentzeichen', () => {
    expect(steuersatzAnzeige(19)).toBe('19 %')
    expect(steuersatzAnzeige(7)).toBe('7 %')
    expect(steuersatzAnzeige(0)).toBe('0 %')
  })
  it('zeigt Kalendertage im deutschen Format', () => {
    expect(datumAnzeige('2026-12-18')).toBe('18.12.2026')
    expect(datumAnzeige('2000-01-01')).toBe('01.01.2000')
  })
})

describe('datumGueltig', () => {
  it.each([
    ['2000-01-01', true],
    ['2099-12-31', true],
    ['2028-02-29', true],
    ['2026-12-18', true],
    ['1999-12-31', false],
    ['2100-01-01', false],
    ['2026-02-29', false],
    ['2026-02-30', false],
    ['2026-13-01', false],
    ['2026-00-10', false],
    ['2026-1-5', false],
    ['18.12.2026', false],
    ['2026-12-18T00:00:00', false],
    ['', false],
  ])('„%s“ ist %s', (iso, erwartet) => {
    expect(datumGueltig(iso)).toBe(erwartet)
  })
})

describe('faelligAm', () => {
  it('rechnet über den Jahreswechsel', () => {
    expect(faelligAm('2026-12-18', 14)).toBe('2027-01-01')
  })
  it('rechnet über den Monatswechsel', () => {
    expect(faelligAm('2026-01-31', 1)).toBe('2026-02-01')
    expect(faelligAm('2026-02-28', 1)).toBe('2026-03-01')
  })
  it('kennt Schaltjahre', () => {
    expect(faelligAm('2028-02-28', 1)).toBe('2028-02-29')
    expect(faelligAm('2028-02-28', 2)).toBe('2028-03-01')
  })
  it('bleibt bei 0 Tagen am selben Tag', () => {
    expect(faelligAm('2026-12-18', 0)).toBe('2026-12-18')
  })
  it('verliert über die Zeitumstellung keinen Tag', () => {
    expect(faelligAm('2026-03-28', 2)).toBe('2026-03-30')
    expect(faelligAm('2026-10-24', 2)).toBe('2026-10-26')
  })
  it('rechnet vom letzten erlaubten Tag 90 Tage weiter', () => {
    expect(faelligAm('2099-12-31', 90)).toBe('2100-03-31')
  })
})

describe('heuteInBerlin', () => {
  it('nimmt im Winter (UTC+1) kurz vor Mitternacht noch den alten Tag', () => {
    expect(heuteInBerlin(new Date('2026-12-31T22:59:59Z'))).toBe('2026-12-31')
  })
  it('nimmt im Winter ab Mitternacht Berliner Zeit den neuen Tag', () => {
    expect(heuteInBerlin(new Date('2026-12-31T23:00:00Z'))).toBe('2027-01-01')
    expect(heuteInBerlin(new Date('2026-12-31T23:30:00Z'))).toBe('2027-01-01')
  })
  it('nimmt im Sommer (UTC+2) kurz vor Mitternacht noch den alten Tag', () => {
    expect(heuteInBerlin(new Date('2026-07-14T21:59:59Z'))).toBe('2026-07-14')
  })
  it('nimmt im Sommer ab Mitternacht Berliner Zeit den neuen Tag', () => {
    expect(heuteInBerlin(new Date('2026-07-14T22:00:00Z'))).toBe('2026-07-15')
  })
})

describe('Meldungen', () => {
  it('hat zu jedem Fehlercode einen Text ohne direkte Anrede', () => {
    expect(MELDUNG).toEqual({
      eingabe_ungueltig: 'Bitte die markierten Felder prüfen.',
      summe_zu_gross: `Die Bruttosumme darf 99.999.999,99${NBSP}€ nicht übersteigen.`,
      firmendaten_unvollstaendig: 'Die Firmendaten sind unvollständig.',
      kunde_nicht_gefunden: 'Dieser Kunde existiert nicht mehr. Bitte einen anderen Kunden wählen.',
      nummernkreis_voll: 'Für dieses Rechnungsjahr sind alle 9999 Rechnungsnummern vergeben.',
      dienst_nicht_erreichbar: 'Die Rechnung konnte nicht gespeichert werden. Bitte erneut versuchen.',
    })
  })
  it('nennt die fehlenden Firmendaten', () => {
    expect(firmendatenMeldung(['Firmenname', 'IBAN'])).toBe(
      'Die Firmendaten sind unvollständig. Es fehlen: Firmenname, IBAN.',
    )
    expect(firmendatenMeldung(['IBAN'])).toBe('Die Firmendaten sind unvollständig. Es fehlen: IBAN.')
  })
  it('bleibt ohne Liste bei der allgemeinen Meldung', () => {
    expect(firmendatenMeldung([])).toBe('Die Firmendaten sind unvollständig.')
  })
})
