import { fehlendePflichtangaben } from './firmendaten.rules'

describe('fehlende Pflichtangaben (AC-13)', () => {
  it('nennt bei leeren Firmendaten alle', () => {
    expect(fehlendePflichtangaben({})).toEqual([
      'Firmenname', 'Straße', 'PLZ', 'Ort', 'Land', 'Steuernummer oder USt-IdNr.', 'IBAN',
    ])
  })
  it('ist leer, wenn alles da ist; eine der beiden Steuerangaben genügt', () => {
    expect(
      fehlendePflichtangaben({
        firmenname: 'A', strasse: 'B', plz: '1', ort: 'C', land: 'DE', ust_idnr: 'DE123456789', iban: 'x',
        steuernummer: null,
      }),
    ).toEqual([])
  })
})
