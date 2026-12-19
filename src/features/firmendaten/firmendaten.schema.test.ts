import { firmendatenSchema, type FirmendatenEingabe } from './firmendaten.schema'

const gueltig: FirmendatenEingabe = {
  firmenname: 'ARIES Büroservice',
  strasse: 'Musterweg 1',
  plz: '12345',
  ort: 'Musterstadt',
  land: 'DE',
  steuernummer: '12/345/67890',
  ust_idnr: '',
  iban: 'DE89370400440532013000',
  bic: '',
  bankname: '',
  telefon: '',
  kontakt_email: '',
  fusszeile: '',
}

const fehlerfelder = (aenderung: Partial<FirmendatenEingabe>) =>
  firmendatenSchema.safeParse({ ...gueltig, ...aenderung }).error?.issues.map((i) => i.path[0]) ?? []

describe('Firmendaten-Schema', () => {
  it('nimmt die Pflichtangaben an und speichert leere freiwillige Felder als „keine Angabe“ (AC-11)', () => {
    const ergebnis = firmendatenSchema.parse(gueltig)
    expect(ergebnis).toMatchObject({ firmenname: 'ARIES Büroservice', ust_idnr: null, bic: null, fusszeile: null })
  })
  it('nimmt eine IBAN mit Leerzeichen und Kleinbuchstaben an und vereinheitlicht sie (EC-7)', () => {
    const ergebnis = firmendatenSchema.parse({ ...gueltig, iban: ' de89 3704 0044 0532 0130 00 ' })
    expect(ergebnis.iban).toBe('DE89370400440532013000')
  })
  it('markiert alle fehlerhaften Felder auf einmal (AC-12)', () => {
    expect(fehlerfelder({ firmenname: ' ', iban: 'DE00', ust_idnr: 'DE1' })).toEqual(
      expect.arrayContaining(['firmenname', 'iban', 'ust_idnr']),
    )
  })
  it('verlangt Steuernummer oder USt-IdNr. und markiert beide', () => {
    expect(fehlerfelder({ steuernummer: '' })).toEqual(['steuernummer', 'ust_idnr'])
    expect(fehlerfelder({ steuernummer: '', ust_idnr: 'de 123456789' })).toEqual([])
  })
  it('prüft die PLZ je nach Land', () => {
    expect(fehlerfelder({ plz: '1234' })).toEqual(['plz'])
    expect(fehlerfelder({ plz: '1010', land: 'AT' })).toEqual([])
  })
  it('lehnt ein unbekanntes Land und eine falsche Steuernummer ab', () => {
    expect(fehlerfelder({ land: 'US' })).toEqual(['land'])
    expect(fehlerfelder({ steuernummer: '123' })).toEqual(['steuernummer'])
  })
  it('zählt Zeichen wie die Datenbank (char_length), nicht UTF-16-Einheiten: an der Grenze geht es, eins darüber nicht', () => {
    expect(fehlerfelder({ firmenname: 'x'.repeat(100) })).toEqual([])
    expect(fehlerfelder({ firmenname: '😀'.repeat(100) })).toEqual([])
    expect(fehlerfelder({ firmenname: '😀'.repeat(101) })).toEqual(['firmenname'])
    expect(fehlerfelder({ fusszeile: '😀'.repeat(500) })).toEqual([])
    expect(fehlerfelder({ fusszeile: '😀'.repeat(501) })).toEqual(['fusszeile'])
  })
  it('prüft die freiwilligen Felder nur, wenn etwas darin steht', () => {
    expect(fehlerfelder({ bic: 'ABC', telefon: 'abc', kontakt_email: 'x', fusszeile: 'x'.repeat(501) })).toEqual([
      'bic', 'telefon', 'kontakt_email', 'fusszeile',
    ])
    expect(firmendatenSchema.parse({ ...gueltig, bic: 'cobadeffxxx' }).bic).toBe('COBADEFFXXX')
  })
})
