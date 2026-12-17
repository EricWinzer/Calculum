import { gesperrtBis, type Versuch } from './anmeldesperre.rules'

const MIN = 60_000
const versuche = (...minuten: number[]): Versuch[] =>
  minuten.map((m, i) => ({ id: String(i), zeitpunkt: m * MIN, zustand: 'fehlgeschlagen' }))

describe('Sperrregel', () => {
  it('lässt 4 Fehlversuche zu', () => {
    expect(gesperrtBis(versuche(0, 1, 2, 3), 5, 4 * MIN)).toBeNull()
  })
  it('sperrt nach 5 Fehlversuchen bis 15 Minuten nach dem letzten (AC-6)', () => {
    expect(gesperrtBis(versuche(0, 1, 2, 3, 4), 5, 5 * MIN)).toBe(19 * MIN)
  })
  it('sperrt auch, wenn die 5 Versuche genau 15 Minuten auseinanderliegen', () => {
    expect(gesperrtBis(versuche(0, 1, 2, 3, 15), 5, 16 * MIN)).toBe(30 * MIN)
  })
  it('sperrt nicht, wenn sie weiter auseinanderliegen', () => {
    expect(gesperrtBis(versuche(0, 1, 2, 3, 16), 5, 17 * MIN)).toBeNull()
  })
  it('gibt nach Ablauf wieder frei', () => {
    expect(gesperrtBis(versuche(0, 0, 0, 0, 0), 5, 15 * MIN)).toBeNull()
  })
})
