import { viesPruefen } from './vies.integration'

vi.mock('server-only', () => ({}))

const antwort = (inhalt: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(inhalt), { status }))
const mitInhalt = (inhalt: unknown, status = 200) => vi.fn(() => antwort(inhalt, status)) as unknown as typeof fetch

describe('VIES-Abfrage', () => {
  it('ruft die Schnittstelle mit Länderpräfix und Rest der Nummer auf, mit Zeitlimit (AC-17)', async () => {
    const zeitlimit = vi.spyOn(AbortSignal, 'timeout')
    const abruf = mitInhalt({ isValid: true, userError: 'VALID' })
    await viesPruefen('DE811128135', abruf)
    expect(zeitlimit).toHaveBeenCalledWith(10_000)
    const [adresse, optionen] = vi.mocked(abruf).mock.calls[0]
    expect(adresse).toBe('https://ec.europa.eu/taxation_customs/vies/rest-api/ms/DE/vat/811128135')
    expect(optionen?.signal).toBeInstanceOf(AbortSignal)
  })

  it('erkennt „gültig“ und „ungültig“ (AC-15)', async () => {
    expect(await viesPruefen('DE811128135', mitInhalt({ isValid: true, userError: 'VALID' }))).toEqual({ ergebnis: 'gueltig' })
    expect(await viesPruefen('DE123456789', mitInhalt({ isValid: false, userError: 'INVALID' }))).toEqual({ ergebnis: 'ungueltig' })
  })

  it.each([
    ['TIMEOUT', 'zeitueberschreitung'],
    ['SERVICE_UNAVAILABLE', 'dienst_nicht_erreichbar'],
    ['MS_UNAVAILABLE', 'land_nicht_verfuegbar'],
    ['MS_MAX_CONCURRENT_REQ', 'dienst_ausgelastet'],
    ['GLOBAL_MAX_CONCURRENT_REQ', 'dienst_ausgelastet'],
    ['SOMETHING_NEW', 'antwort_unerwartet'],
  ])('bildet das VIES-Fehlerwort %s auf „nicht prüfbar“ mit Grund %s ab (AC-18, AC-19)', async (fehlerwort, grund) => {
    expect(await viesPruefen('DE123456789', mitInhalt({ isValid: false, userError: fehlerwort }))).toEqual({
      ergebnis: 'nicht_pruefbar',
      grund,
    })
  })

  it('wirft bei Ausfall nie, sondern liefert „nicht prüfbar“ (EC-1)', async () => {
    const zeitlimit = vi.fn(() => Promise.reject(new DOMException('abgelaufen', 'TimeoutError'))) as unknown as typeof fetch
    const netz = vi.fn(() => Promise.reject(new TypeError('fetch failed'))) as unknown as typeof fetch
    expect(await viesPruefen('DE123456789', zeitlimit)).toEqual({ ergebnis: 'nicht_pruefbar', grund: 'zeitueberschreitung' })
    expect(await viesPruefen('DE123456789', netz)).toEqual({ ergebnis: 'nicht_pruefbar', grund: 'dienst_nicht_erreichbar' })
  })

  it('wertet HTTP-Fehler und unlesbare Antworten als „nicht prüfbar“ (AC-18)', async () => {
    expect(await viesPruefen('DE123456789', mitInhalt({}, 503))).toEqual({ ergebnis: 'nicht_pruefbar', grund: 'dienst_nicht_erreichbar' })
    expect(await viesPruefen('DE123456789', mitInhalt({}, 429))).toEqual({ ergebnis: 'nicht_pruefbar', grund: 'dienst_ausgelastet' })
    const kaputt = vi.fn(() => Promise.resolve(new Response('<html>', { status: 200 }))) as unknown as typeof fetch
    expect(await viesPruefen('DE123456789', kaputt)).toEqual({ ergebnis: 'nicht_pruefbar', grund: 'antwort_unerwartet' })
    expect(await viesPruefen('DE123456789', mitInhalt({ irgendwas: 1 }))).toEqual({ ergebnis: 'nicht_pruefbar', grund: 'antwort_unerwartet' })
  })

  // BUG-2: Kopf kommt, Inhalt stockt, das Zeitlimit bricht das Lesen ab.
  it('wertet ein Zeitlimit beim Lesen des Inhalts als Zeitüberschreitung (BUG-2)', async () => {
    const stockt = vi.fn(() =>
      Promise.resolve({
        status: 200,
        ok: true,
        json: () => Promise.reject(new DOMException('abgelaufen', 'TimeoutError')),
      }),
    ) as unknown as typeof fetch
    expect(await viesPruefen('DE123456789', stockt)).toEqual({ ergebnis: 'nicht_pruefbar', grund: 'zeitueberschreitung' })
  })

  it('ruft VIES für ein nicht abgedecktes Präfix gar nicht erst auf (AC-19)', async () => {
    const abruf = mitInhalt({ isValid: true })
    expect(await viesPruefen('CHE123456789', abruf)).toEqual({ ergebnis: 'nicht_pruefbar', grund: 'land_nicht_abgedeckt' })
    expect(abruf).not.toHaveBeenCalled()
  })

  it('setzt keine Zeichen aus der Nummer in die Adresse, die dort nichts zu suchen haben (SEC-02)', async () => {
    const abruf = mitInhalt({ isValid: true })
    expect(await viesPruefen('DE12/../3', abruf)).toEqual({ ergebnis: 'ungueltig' })
    expect(abruf).not.toHaveBeenCalled()
  })
})
