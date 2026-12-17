import { describe, expect, it } from 'vitest'
import { gesperrtFehler, wartezeitInMinuten } from './konto.rules'

describe('Wartezeit der Sperre (AC-6)', () => {
  it('rundet auf volle Minuten auf', () => {
    expect(wartezeitInMinuten(15 * 60_000, 0)).toBe(15)
    expect(wartezeitInMinuten(14 * 60_000 + 1, 0)).toBe(15)
  })

  it('nennt nie weniger als eine Minute', () => {
    expect(wartezeitInMinuten(1_000, 0)).toBe(1)
    expect(wartezeitInMinuten(0, 5_000)).toBe(1)
  })

  it('unterscheidet Einzahl und Mehrzahl', () => {
    expect(gesperrtFehler(60_000, 0).meldung).toBe(
      'Zu viele Fehlversuche. Erneuter Versuch in 1 Minute möglich.',
    )
    expect(gesperrtFehler(15 * 60_000, 0).meldung).toBe(
      'Zu viele Fehlversuche. Erneuter Versuch in 15 Minuten möglich.',
    )
  })
})
