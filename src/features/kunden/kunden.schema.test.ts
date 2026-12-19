import { kundeSchema, type KundeEingabe } from './kunden.schema'

const gueltig: KundeEingabe = {
  kundenart: 'unternehmen',
  name: 'Muster GmbH',
  strasse: 'Hauptstraße 1',
  plz: '12345',
  ort: 'Musterstadt',
  land: 'DE',
  ust_idnr: '',
  email: '',
}

const fehlerfelder = (eingabe: Partial<KundeEingabe>) => {
  const ergebnis = kundeSchema.safeParse({ ...gueltig, ...eingabe })
  return ergebnis.success ? [] : [...new Set(ergebnis.error.issues.map((i) => String(i.path[0])))]
}

describe('Kunden-Schema', () => {
  it('nimmt ein Unternehmen mit Pflichtangaben an; leere freiwillige Felder werden „keine Angabe“ (AC-6)', () => {
    const ergebnis = kundeSchema.safeParse(gueltig)
    expect(ergebnis.success && ergebnis.data).toMatchObject({ ust_idnr: null, email: null })
  })

  it('nimmt eine Privatperson ohne USt-IdNr. an (AC-7)', () => {
    expect(fehlerfelder({ kundenart: 'privatperson', name: 'Erika Mustermann' })).toEqual([])
  })

  it('markiert alle fehlenden Pflichtangaben auf einmal (AC-8)', () => {
    expect(fehlerfelder({ name: '', strasse: ' ', plz: '', ort: '', land: '' })).toEqual([
      'name',
      'strasse',
      'plz',
      'ort',
      'land',
    ])
  })

  it('prüft Längen, PLZ nach Land, E-Mail und Land (AC-8)', () => {
    expect(fehlerfelder({ name: 'x'.repeat(101) })).toEqual(['name'])
    expect(fehlerfelder({ strasse: 'x'.repeat(101) })).toEqual(['strasse'])
    expect(fehlerfelder({ ort: 'x'.repeat(61) })).toEqual(['ort'])
    expect(fehlerfelder({ plz: '1234' })).toEqual(['plz'])
    expect(fehlerfelder({ plz: '1010', land: 'AT' })).toEqual([])
    expect(fehlerfelder({ email: 'kein-at' })).toEqual(['email'])
    expect(fehlerfelder({ land: 'XX' })).toEqual(['land'])
  })

  it('zählt Zeichen wie die Datenbank (char_length), nicht UTF-16-Einheiten: an der Grenze geht es, eins darüber nicht (AC-8)', () => {
    expect(fehlerfelder({ name: 'x'.repeat(100) })).toEqual([])
    expect(fehlerfelder({ name: '😀'.repeat(100) })).toEqual([])
    expect(fehlerfelder({ name: '😀'.repeat(101) })).toEqual(['name'])
    expect(fehlerfelder({ ort: '😀'.repeat(60) })).toEqual([])
    expect(fehlerfelder({ ort: '😀'.repeat(61) })).toEqual(['ort'])
  })

  it('vereinheitlicht die USt-IdNr. ohne Leerzeichen in Großbuchstaben (AC-11)', () => {
    const ergebnis = kundeSchema.safeParse({ ...gueltig, ust_idnr: ' de 123 456 789 ' })
    expect(ergebnis.success && ergebnis.data.ust_idnr).toBe('DE123456789')
  })

  it('lehnt falsch aufgebaute und Nicht-EU-Nummern ab (AC-8, EC-9, EC-10)', () => {
    expect(fehlerfelder({ ust_idnr: 'DE12345' })).toEqual(['ust_idnr'])
    expect(fehlerfelder({ ust_idnr: 'CHE123456789', land: 'CH', plz: '8001' })).toEqual(['ust_idnr'])
  })

  it('lehnt bei Privatpersonen jede USt-IdNr. ab (AC-7)', () => {
    expect(fehlerfelder({ kundenart: 'privatperson', ust_idnr: 'DE123456789' })).toEqual(['ust_idnr'])
  })

  it('verlangt eine bekannte Kundenart', () => {
    expect(kundeSchema.safeParse({ ...gueltig, kundenart: 'verein' }).success).toBe(false)
  })
})
