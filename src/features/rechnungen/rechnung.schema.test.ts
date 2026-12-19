import {
  LEERE_POSITION,
  rechnungSchema,
  rechnungStart,
  type PositionEingabe,
  type RechnungEingabe,
} from './rechnung.schema'

// Gültige UUID (Version 4), wie sie die Datenbank vergibt.
const KUNDE = '3f2b8c1e-4d5a-4e6f-9a7b-1c2d3e4f5a6b'

const MENGE_MELDUNG = 'Menge als Zahl größer 0 eingeben, höchstens drei Nachkommastellen, z. B. 1,5.'
const PREIS_MELDUNG = 'Betrag mit Komma eingeben, z. B. 19,90.'
const DATUM_MELDUNG = 'Bitte ein Datum zwischen 01.01.2000 und 31.12.2099 eingeben.'
const ZAHLUNGSZIEL_MELDUNG = 'Zahlungsziel in ganzen Tagen von 0 bis 90 eingeben.'

const position = (abweichung: Partial<PositionEingabe> = {}): PositionEingabe => ({
  beschreibung: 'Beratung',
  menge: '2',
  einheit: 'Stunden',
  einzelpreis: '80,00',
  steuersatz: '19',
  ...abweichung,
})

const gueltig: RechnungEingabe = {
  kunde_id: KUNDE,
  rechnungsdatum: '2026-12-18',
  leistungsdatum: '2026-12-10',
  zahlungsziel: '14',
  positionen: [position()],
}

const fehler = (abweichung: Partial<RechnungEingabe>) => {
  const ergebnis = rechnungSchema.safeParse({ ...gueltig, ...abweichung })
  return ergebnis.success ? [] : ergebnis.error.issues.map((i) => ({ pfad: i.path, meldung: i.message }))
}

const positionsfehler = (abweichung: Partial<PositionEingabe>) => fehler({ positionen: [position(abweichung)] })

const ausgabe = (abweichung: Partial<RechnungEingabe>) => rechnungSchema.parse({ ...gueltig, ...abweichung })

const ausgabePosition = (abweichung: Partial<PositionEingabe>) =>
  ausgabe({ positionen: [position(abweichung)] }).positionen[0]

describe('Rechnungs-Schema', () => {
  it('liest eine gültige Eingabe: Ränder entfernt, Menge in Tausendsteln, Preis in Cent (AC-3, AC-4)', () => {
    const ergebnis = rechnungSchema.parse({
      kunde_id: ` ${KUNDE} `,
      rechnungsdatum: ' 2026-12-18 ',
      leistungsdatum: '2026-12-10 ',
      zahlungsziel: ' 14 ',
      positionen: [
        { beschreibung: '  Beratung vor Ort ', menge: ' 1,5 ', einheit: ' Stunden ', einzelpreis: ' 19,90 ', steuersatz: ' 7 ' },
        { beschreibung: 'Material', menge: '3', einheit: 'Stück', einzelpreis: '0', steuersatz: '0' },
      ],
    })

    expect(ergebnis).toEqual({
      kunde_id: KUNDE,
      rechnungsdatum: '2026-12-18',
      leistungsdatum: '2026-12-10',
      zahlungsziel: 14,
      positionen: [
        { beschreibung: 'Beratung vor Ort', menge: BigInt(1500), einheit: 'Stunden', einzelpreis: BigInt(1990), steuersatz: 7 },
        { beschreibung: 'Material', menge: BigInt(3000), einheit: 'Stück', einzelpreis: BigInt(0), steuersatz: 0 },
      ],
    })
    expect(typeof ergebnis.positionen[0].menge).toBe('bigint')
    expect(typeof ergebnis.positionen[0].einzelpreis).toBe('bigint')
  })

  it('meldet alle Fehler auf einmal, in der Reihenfolge des Formulars (AC-6)', () => {
    expect(
      fehler({
        kunde_id: '',
        rechnungsdatum: '',
        leistungsdatum: '2100-01-01',
        zahlungsziel: '91',
        positionen: [
          position({ beschreibung: '   ', menge: '0' }),
          position(),
          position({ einheit: '', einzelpreis: '1.234,56', steuersatz: '16' }),
        ],
      }),
    ).toEqual([
      { pfad: ['kunde_id'], meldung: 'Bitte einen Kunden wählen.' },
      { pfad: ['rechnungsdatum'], meldung: 'Bitte ein Rechnungsdatum eingeben.' },
      { pfad: ['leistungsdatum'], meldung: DATUM_MELDUNG },
      { pfad: ['zahlungsziel'], meldung: ZAHLUNGSZIEL_MELDUNG },
      { pfad: ['positionen', 0, 'beschreibung'], meldung: 'Bitte eine Beschreibung eingeben.' },
      { pfad: ['positionen', 0, 'menge'], meldung: MENGE_MELDUNG },
      { pfad: ['positionen', 2, 'einheit'], meldung: 'Bitte eine Einheit eingeben.' },
      { pfad: ['positionen', 2, 'einzelpreis'], meldung: PREIS_MELDUNG },
      { pfad: ['positionen', 2, 'steuersatz'], meldung: 'Bitte 19 %, 7 % oder 0 % wählen.' },
    ])
  })

  it('verlangt einen Kunden mit gültiger Kennung (AC-3)', () => {
    const meldung = [{ pfad: ['kunde_id'], meldung: 'Bitte einen Kunden wählen.' }]
    expect(fehler({ kunde_id: '' })).toEqual(meldung)
    expect(fehler({ kunde_id: '   ' })).toEqual(meldung)
    expect(fehler({ kunde_id: 'kunde-1' })).toEqual(meldung)
    expect(fehler({ kunde_id: '3f2b8c1e-4d5a-4e6f-9a7b-1c2d3e4f5a6' })).toEqual(meldung)
  })

  it('prüft Rechnungs- und Leistungsdatum auf Pflicht, Format und den Bereich 2000 bis 2099 (AC-3)', () => {
    expect(fehler({ rechnungsdatum: '  ' })).toEqual([
      { pfad: ['rechnungsdatum'], meldung: 'Bitte ein Rechnungsdatum eingeben.' },
    ])
    expect(fehler({ leistungsdatum: '' })).toEqual([
      { pfad: ['leistungsdatum'], meldung: 'Bitte ein Leistungsdatum eingeben.' },
    ])
    for (const datum of ['1999-12-31', '2100-01-01', '2026-02-30', '18.12.2026', '2026-1-5']) {
      expect(fehler({ rechnungsdatum: datum, leistungsdatum: datum })).toEqual([
        { pfad: ['rechnungsdatum'], meldung: DATUM_MELDUNG },
        { pfad: ['leistungsdatum'], meldung: DATUM_MELDUNG },
      ])
    }
    expect(fehler({ rechnungsdatum: '2000-01-01', leistungsdatum: '2099-12-31' })).toEqual([])
  })

  it('erlaubt ein Leistungsdatum vor und nach dem Rechnungsdatum (AC-3)', () => {
    expect(fehler({ rechnungsdatum: '2026-12-18', leistungsdatum: '2026-11-30' })).toEqual([])
    expect(fehler({ rechnungsdatum: '2026-12-18', leistungsdatum: '2027-01-15' })).toEqual([])
  })

  it('nimmt als Zahlungsziel nur ganze Tage von 0 bis 90 (AC-3)', () => {
    expect(ausgabe({ zahlungsziel: '0' }).zahlungsziel).toBe(0)
    expect(ausgabe({ zahlungsziel: '90' }).zahlungsziel).toBe(90)
    for (const zahlungsziel of ['91', '-1', '1,5', '', '  ', '1e1', 'vierzehn']) {
      expect(fehler({ zahlungsziel })).toEqual([{ pfad: ['zahlungsziel'], meldung: ZAHLUNGSZIEL_MELDUNG }])
    }
  })

  it('verlangt 1 bis 50 Positionen (AC-4)', () => {
    expect(fehler({ positionen: [] })).toEqual([{ pfad: ['positionen'], meldung: 'Mindestens eine Position.' }])
    expect(fehler({ positionen: Array.from({ length: 51 }, () => position()) })).toEqual([
      { pfad: ['positionen'], meldung: 'Höchstens 50 Positionen.' },
    ])
    expect(ausgabe({ positionen: Array.from({ length: 50 }, () => position()) }).positionen).toHaveLength(50)
  })

  it('verlangt eine Beschreibung mit höchstens 200 Zeichen nach dem Entfernen der Ränder (AC-4)', () => {
    expect(positionsfehler({ beschreibung: '' })).toEqual([
      { pfad: ['positionen', 0, 'beschreibung'], meldung: 'Bitte eine Beschreibung eingeben.' },
    ])
    expect(positionsfehler({ beschreibung: '    ' })).toEqual([
      { pfad: ['positionen', 0, 'beschreibung'], meldung: 'Bitte eine Beschreibung eingeben.' },
    ])
    expect(ausgabePosition({ beschreibung: 'x'.repeat(200) }).beschreibung).toHaveLength(200)
    expect(ausgabePosition({ beschreibung: `  ${'x'.repeat(200)}  ` }).beschreibung).toHaveLength(200)
    expect(positionsfehler({ beschreibung: 'x'.repeat(201) })).toEqual([
      { pfad: ['positionen', 0, 'beschreibung'], meldung: 'Höchstens 200 Zeichen.' },
    ])
  })

  it('liest die Menge mit Komma, größer 0 und höchstens 99.999,999 (AC-4, EC-7)', () => {
    expect(ausgabePosition({ menge: '99999,999' }).menge).toBe(BigInt(99999999))
    expect(ausgabePosition({ menge: '0,001' }).menge).toBe(BigInt(1))
    expect(positionsfehler({ menge: '100000' })).toEqual([
      { pfad: ['positionen', 0, 'menge'], meldung: 'Höchstens 99.999,999.' },
    ])
    for (const menge of ['0', '0,000', '1.5', '1,2345', '-1', '', '  ', 'zwei']) {
      expect(positionsfehler({ menge })).toEqual([{ pfad: ['positionen', 0, 'menge'], meldung: MENGE_MELDUNG }])
    }
  })

  it('zählt Zeichen statt UTF-16-Einheiten: 200 Emoji sind erlaubt, 201 nicht (AC-4)', () => {
    expect(positionsfehler({ beschreibung: '😀'.repeat(200) })).toEqual([])
    expect(positionsfehler({ beschreibung: '😀'.repeat(201) })).toEqual([
      { pfad: ['positionen', 0, 'beschreibung'], meldung: 'Höchstens 200 Zeichen.' },
    ])
    expect(positionsfehler({ einheit: '😀'.repeat(20) })).toEqual([])
  })

  it('verlangt eine Einheit mit höchstens 20 Zeichen (AC-4)', () => {
    expect(positionsfehler({ einheit: '  ' })).toEqual([
      { pfad: ['positionen', 0, 'einheit'], meldung: 'Bitte eine Einheit eingeben.' },
    ])
    expect(ausgabePosition({ einheit: 'x'.repeat(20) }).einheit).toHaveLength(20)
    expect(positionsfehler({ einheit: 'x'.repeat(21) })).toEqual([
      { pfad: ['positionen', 0, 'einheit'], meldung: 'Höchstens 20 Zeichen.' },
    ])
  })

  it('liest den Einzelpreis mit Komma von 0 bis 999.999,99 € (AC-4, EC-7)', () => {
    expect(ausgabePosition({ einzelpreis: '999999,99' }).einzelpreis).toBe(BigInt(99999999))
    expect(ausgabePosition({ einzelpreis: '0' }).einzelpreis).toBe(BigInt(0))
    expect(ausgabePosition({ einzelpreis: '19,9' }).einzelpreis).toBe(BigInt(1990))
    expect(ausgabePosition({ einzelpreis: '1234,56' }).einzelpreis).toBe(BigInt(123456))
    // Geschütztes Leerzeichen vor dem €-Zeichen, wie bei allen Beträgen der App.
    expect(positionsfehler({ einzelpreis: '1000000' })).toEqual([
      { pfad: ['positionen', 0, 'einzelpreis'], meldung: 'Höchstens 999.999,99 €.' },
    ])
    for (const einzelpreis of ['1.234,56', '19.90', '-1', '1,999', '', '  ', '19,90 €']) {
      expect(positionsfehler({ einzelpreis })).toEqual([
        { pfad: ['positionen', 0, 'einzelpreis'], meldung: PREIS_MELDUNG },
      ])
    }
  })

  it('nimmt nur die Steuersätze 19 %, 7 % und 0 % (AC-4)', () => {
    expect(ausgabePosition({ steuersatz: '19' }).steuersatz).toBe(19)
    expect(ausgabePosition({ steuersatz: '7' }).steuersatz).toBe(7)
    expect(ausgabePosition({ steuersatz: '0' }).steuersatz).toBe(0)
    for (const steuersatz of ['16', '', '7 %', '07']) {
      expect(positionsfehler({ steuersatz })).toEqual([
        { pfad: ['positionen', 0, 'steuersatz'], meldung: 'Bitte 19 %, 7 % oder 0 % wählen.' },
      ])
    }
  })

  it('liefert die Startwerte des Formulars und die leere Position (AC-3, AC-4)', () => {
    expect(LEERE_POSITION).toEqual({ beschreibung: '', menge: '', einheit: 'Stück', einzelpreis: '', steuersatz: '19' })

    const start = rechnungStart('2026-12-18')
    expect(start).toEqual({
      kunde_id: '',
      rechnungsdatum: '2026-12-18',
      leistungsdatum: '2026-12-18',
      zahlungsziel: '14',
      positionen: [{ beschreibung: '', menge: '', einheit: 'Stück', einzelpreis: '', steuersatz: '19' }],
    })
    // Jede neue Rechnung bekommt eine eigene Position, nicht die gemeinsame Vorlage.
    expect(start.positionen[0]).not.toBe(LEERE_POSITION)
  })

  it('beanstandet an den Startwerten nur, was der Nutzer noch eingeben muss (AC-3)', () => {
    const ergebnis = rechnungSchema.safeParse(rechnungStart('2026-12-18'))
    expect(ergebnis.success ? [] : ergebnis.error.issues.map((i) => i.path)).toEqual([
      ['kunde_id'],
      ['positionen', 0, 'beschreibung'],
      ['positionen', 0, 'menge'],
      ['positionen', 0, 'einzelpreis'],
    ])
  })
})
