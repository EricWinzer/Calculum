import { redirect } from 'next/navigation'
import { kundeAendern, kundeAnlegen, kundeLoeschen, ustIdnrPruefen } from './kunden.actions'

const nutzerHolen = vi.fn()
const anlegen = vi.fn()
const aendern = vi.fn()
const kundeLaden = vi.fn()
const loeschen = vi.fn()
const pruefungSpeichern = vi.fn()
const pruefungBeginnen = vi.fn()
const viesPruefen = vi.fn()
const neuLaden = vi.fn()

const { DienstNichtErreichbar } = vi.hoisted(() => ({
  DienstNichtErreichbar: class DienstNichtErreichbar extends Error {},
}))

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ revalidatePath: (...a: unknown[]) => neuLaden(...a) }))
vi.mock('@/lib/auth/zugang', () => ({
  angemeldetenNutzerHolen: () => nutzerHolen(),
  DienstNichtErreichbar,
}))
vi.mock('./kunden.data', () => ({
  kundeAnlegen: (...a: unknown[]) => anlegen(...a),
  kundeAendern: (...a: unknown[]) => aendern(...a),
  kundeLaden: (...a: unknown[]) => kundeLaden(...a),
  kundeLoeschen: (...a: unknown[]) => loeschen(...a),
  pruefungSpeichern: (...a: unknown[]) => pruefungSpeichern(...a),
}))
vi.mock('./ustidnr-drosselung', () => ({ pruefungBeginnen: (...a: unknown[]) => pruefungBeginnen(...a) }))
vi.mock('./vies.integration', () => ({ viesPruefen: (...a: unknown[]) => viesPruefen(...a) }))

const unternehmen = {
  kundenart: 'unternehmen', name: 'Muster GmbH', strasse: 'Hauptstraße 1', plz: '12345',
  ort: 'Musterstadt', land: 'DE', ust_idnr: 'DE 123 456 789', email: '',
}
const stand = { id: 'k1', kundenart: 'unternehmen', ust_idnr: 'DE123456789' }

beforeEach(() => {
  vi.clearAllMocks()
  nutzerHolen.mockResolvedValue({ id: 'konto-a' })
  anlegen.mockResolvedValue('k1')
  aendern.mockResolvedValue(true)
  kundeLaden.mockResolvedValue(stand)
  loeschen.mockResolvedValue('geloescht')
  pruefungSpeichern.mockResolvedValue('gespeichert')
  pruefungBeginnen.mockReturnValue({ frei: true })
  viesPruefen.mockResolvedValue({ ergebnis: 'gueltig' })
})

describe('Kunde anlegen', () => {
  it('speichert zuerst, prüft dann und hält den Abruf im Verlauf fest (AC-9, AC-15)', async () => {
    const ergebnis = await kundeAnlegen(unternehmen)
    expect(ergebnis).toEqual({ ok: true, kundeId: 'k1', pruefung: { art: 'geprueft', ergebnis: 'gueltig', grund: null } })
    expect(anlegen.mock.calls[0][0]).toMatchObject({ ust_idnr: 'DE123456789', email: null })
    expect(viesPruefen).toHaveBeenCalledWith('DE123456789')
    expect(pruefungSpeichern).toHaveBeenCalledWith({ kundeId: 'k1', nummer: 'DE123456789', ergebnis: 'gueltig', grund: null })
    expect(anlegen.mock.invocationCallOrder[0]).toBeLessThan(viesPruefen.mock.invocationCallOrder[0])
  })
  it('prüft nicht, wenn keine USt-IdNr. eingetragen ist (AC-7)', async () => {
    const ergebnis = await kundeAnlegen({ ...unternehmen, kundenart: 'privatperson', ust_idnr: '' })
    expect(ergebnis).toMatchObject({ ok: true, pruefung: null })
    expect(viesPruefen).not.toHaveBeenCalled()
  })
  it('speichert bei Fehlern nichts und nennt die Felder, ohne VIES aufzurufen (AC-8, EC-9)', async () => {
    const ergebnis = await kundeAnlegen({ ...unternehmen, name: '', ust_idnr: 'DE12' })
    expect(ergebnis).toMatchObject({ ok: false, code: 'eingabe_ungueltig' })
    expect(!ergebnis.ok && 'feldfehler' in ergebnis && Object.keys(ergebnis.feldfehler)).toEqual(['name', 'ust_idnr'])
    expect(anlegen).not.toHaveBeenCalled()
    expect(viesPruefen).not.toHaveBeenCalled()
  })
  it('behält den Kunden, wenn VIES ausfällt, und hält „nicht prüfbar“ mit Grund fest (AC-18, EC-1)', async () => {
    viesPruefen.mockResolvedValue({ ergebnis: 'nicht_pruefbar', grund: 'zeitueberschreitung' })
    const ergebnis = await kundeAnlegen(unternehmen)
    expect(ergebnis).toMatchObject({ ok: true, pruefung: { art: 'geprueft', ergebnis: 'nicht_pruefbar', grund: 'zeitueberschreitung' } })
    expect(pruefungSpeichern).toHaveBeenCalledWith(expect.objectContaining({ ergebnis: 'nicht_pruefbar', grund: 'zeitueberschreitung' }))
  })
  it('lehnt die Prüfung bei zu vielen Abrufen ab, ohne VIES und ohne Verlaufseintrag (AC-21)', async () => {
    pruefungBeginnen.mockReturnValue({ frei: false })
    const ergebnis = await kundeAnlegen(unternehmen)
    expect(ergebnis).toMatchObject({ ok: true, kundeId: 'k1', pruefung: { art: 'gedrosselt' } })
    expect(viesPruefen).not.toHaveBeenCalled()
    expect(pruefungSpeichern).not.toHaveBeenCalled()
  })
  it('speichert nichts, wenn es den Kunden nicht mehr gibt (EC-3)', async () => {
    pruefungSpeichern.mockResolvedValue('kunde_fehlt')
    expect(await kundeAnlegen(unternehmen)).toMatchObject({ ok: true, pruefung: { art: 'kunde_fehlt' } })
  })
  it('leitet ohne Sitzung weiter und schreibt nichts (EC-6)', async () => {
    nutzerHolen.mockRejectedValue(new Error('REDIRECT /anmelden'))
    await expect(kundeAnlegen(unternehmen)).rejects.toThrow('REDIRECT /anmelden')
    expect(anlegen).not.toHaveBeenCalled()
  })
  it('meldet, wenn der Dienst nicht erreichbar ist', async () => {
    anlegen.mockRejectedValue(new DienstNichtErreichbar())
    expect(await kundeAnlegen(unternehmen)).toMatchObject({ ok: false, code: 'dienst_nicht_erreichbar' })
  })
})

// BUG-3: Ist der Kunde gespeichert und scheitert danach nur die Prüfung, ist das ein Teilerfolg.
// Eine Fehlermeldung mit „Erneut versuchen“ würde den Kunden beim zweiten Absenden doppelt anlegen.
describe('Prüfung scheitert, nachdem der Kunde gespeichert ist (BUG-3)', () => {
  it('meldet das Anlegen als gespeichert, auch wenn der Dienst beim Schreiben der Prüfung ausfällt', async () => {
    pruefungSpeichern.mockRejectedValue(new DienstNichtErreichbar())
    expect(await kundeAnlegen(unternehmen)).toEqual({ ok: true, kundeId: 'k1', pruefung: { art: 'nicht_abgeschlossen' } })
    expect(anlegen).toHaveBeenCalledTimes(1)
    expect(neuLaden).toHaveBeenCalledWith('/kunden')
  })
  it('gilt auch für jeden anderen Fehler beim Schreiben der Prüfung', async () => {
    pruefungSpeichern.mockRejectedValue(new Error('Kunden Speichern der Prüfung fehlgeschlagen'))
    expect(await kundeAnlegen(unternehmen)).toEqual({ ok: true, kundeId: 'k1', pruefung: { art: 'nicht_abgeschlossen' } })
  })
  // BUG-7: Ein Programmfehler darf nicht lautlos als „nicht abgeschlossen“ enden.
  it('protokolliert einen unerwarteten Fehler, aber keinen bekannten Dienstausfall (BUG-7)', async () => {
    const protokoll = vi.spyOn(console, 'error').mockImplementation(() => {})
    pruefungSpeichern.mockRejectedValue(new DienstNichtErreichbar())
    await kundeAnlegen(unternehmen)
    expect(protokoll).not.toHaveBeenCalled()
    viesPruefen.mockRejectedValue(new TypeError('Programmfehler'))
    expect(await kundeAnlegen(unternehmen)).toEqual({ ok: true, kundeId: 'k1', pruefung: { art: 'nicht_abgeschlossen' } })
    expect(protokoll).toHaveBeenCalledTimes(1)
    expect(protokoll.mock.calls[0].join(' ')).toContain('TypeError')
    protokoll.mockRestore()
  })
  // BUG-15: Die Datenschicht hat ihren Fehler schon mit Code und Status protokolliert.
  it('protokolliert einen Fehler der Datenschicht nicht noch einmal (BUG-15)', async () => {
    const protokoll = vi.spyOn(console, 'error').mockImplementation(() => {})
    pruefungSpeichern.mockRejectedValue(Object.assign(new Error('Kunden Speichern der Prüfung fehlgeschlagen'), { protokolliert: true }))
    expect(await kundeAnlegen(unternehmen)).toMatchObject({ ok: true, pruefung: { art: 'nicht_abgeschlossen' } })
    expect(protokoll).not.toHaveBeenCalled()
    protokoll.mockRestore()
  })
  it('meldet das Ändern als gespeichert, auch wenn die Prüfung danach scheitert', async () => {
    pruefungSpeichern.mockRejectedValue(new DienstNichtErreichbar())
    expect(await kundeAendern('k1', { ...unternehmen, ust_idnr: 'DE987654321' })).toEqual({
      ok: true,
      kundeId: 'k1',
      pruefung: { art: 'nicht_abgeschlossen' },
    })
    expect(neuLaden).toHaveBeenCalledWith('/kunden/k1')
  })
  it('leitet bei beendeter Sitzung weiter, statt einen Teilerfolg zu melden (EC-6)', async () => {
    pruefungSpeichern.mockImplementation(() => {
      redirect('/anmelden')
    })
    await expect(kundeAnlegen(unternehmen)).rejects.toMatchObject({ digest: expect.stringContaining('NEXT_REDIRECT') })
  })
  it('meldet beim Erneut-Prüfen weiter einen Fehler, denn dort ist nichts gespeichert worden (AC-16)', async () => {
    pruefungSpeichern.mockRejectedValue(new DienstNichtErreichbar())
    expect(await ustIdnrPruefen('k1')).toMatchObject({ ok: false, code: 'dienst_nicht_erreichbar' })
  })
})

describe('Kunde ändern', () => {
  // BUG-16: Ein Neu-Rendern der Seite eines gelöschten Kunden ersetzt das Formular durch „nicht gefunden“.
  it('lädt die Kundenseite nicht neu, wenn der Kunde während der Prüfung gelöscht wurde (BUG-16)', async () => {
    pruefungSpeichern.mockResolvedValue('kunde_fehlt')
    expect(await kundeAendern('k1', { ...unternehmen, ust_idnr: 'DE987654321' })).toMatchObject({
      ok: true,
      pruefung: { art: 'kunde_fehlt' },
    })
    expect(neuLaden).not.toHaveBeenCalledWith('/kunden/k1')
  })
  // BUG-17: Next rendert bei jeder Revalidierung die offene Seite neu, nicht nur den genannten Pfad; deren
  // notFound() ersetzt die Meldung des Formulars. Bei „Kunde fehlt“ darf deshalb gar nichts neu geladen werden.
  it('lädt bei einem während der Prüfung gelöschten Kunden gar nichts neu (BUG-17, EC-3)', async () => {
    pruefungSpeichern.mockResolvedValue('kunde_fehlt')
    await kundeAendern('k1', { ...unternehmen, ust_idnr: 'DE987654321' })
    expect(neuLaden).not.toHaveBeenCalled()
  })
  it('prüft nur bei geänderter Nummer neu (AC-10, AC-20)', async () => {
    expect(await kundeAendern('k1', { ...unternehmen, ust_idnr: 'DE123456789' })).toMatchObject({ ok: true, pruefung: null })
    expect(viesPruefen).not.toHaveBeenCalled()
    expect(await kundeAendern('k1', { ...unternehmen, ust_idnr: 'DE987654321' })).toMatchObject({ ok: true, pruefung: { art: 'geprueft' } })
    expect(viesPruefen).toHaveBeenCalledWith('DE987654321')
  })
  it('nimmt eine andere Kundenart nicht an (AC-10)', async () => {
    await kundeAendern('k1', { ...unternehmen, kundenart: 'privatperson' })
    expect(aendern.mock.calls[0][1]).toMatchObject({ kundenart: 'unternehmen' })
  })
  it('prüft bei gelöschter Nummer nicht (AC-20)', async () => {
    expect(await kundeAendern('k1', { ...unternehmen, ust_idnr: '' })).toMatchObject({ ok: true, pruefung: null })
    expect(viesPruefen).not.toHaveBeenCalled()
  })
  it('findet einen fremden oder fehlenden Kunden nicht (AC-26)', async () => {
    kundeLaden.mockResolvedValue(null)
    expect(await kundeAendern('fremd', unternehmen)).toMatchObject({ ok: false, code: 'kunde_nicht_gefunden' })
    expect(aendern).not.toHaveBeenCalled()
  })
  it('meldet, wenn der Kunde zwischen Laden und Ändern gelöscht wurde (EC-3)', async () => {
    aendern.mockResolvedValue(false)
    expect(await kundeAendern('k1', unternehmen)).toMatchObject({ ok: false, code: 'kunde_nicht_gefunden' })
  })
})

describe('Erneut prüfen', () => {
  it('prüft die heutige Nummer erneut (AC-16)', async () => {
    expect(await ustIdnrPruefen('k1')).toMatchObject({ ok: true, pruefung: { art: 'geprueft', ergebnis: 'gueltig' } })
    expect(viesPruefen).toHaveBeenCalledWith('DE123456789')
  })
  // BUG-14: Ein Neu-Rendern der Seite eines gelöschten Kunden ersetzt die Meldung durch „nicht gefunden“.
  it('lädt nichts neu, wenn der Kunde während der Prüfung gelöscht wurde (BUG-14, EC-3)', async () => {
    pruefungSpeichern.mockResolvedValue('kunde_fehlt')
    expect(await ustIdnrPruefen('k1')).toEqual({ ok: true, pruefung: { art: 'kunde_fehlt' } })
    expect(neuLaden).not.toHaveBeenCalled()
  })
  it('prüft nichts ohne Nummer oder bei Privatpersonen (EC-8)', async () => {
    kundeLaden.mockResolvedValue({ ...stand, ust_idnr: null })
    expect(await ustIdnrPruefen('k1')).toMatchObject({ ok: false, code: 'keine_ust_idnr' })
    expect(viesPruefen).not.toHaveBeenCalled()
  })
  it('findet einen fremden Kunden nicht (AC-26)', async () => {
    kundeLaden.mockResolvedValue(null)
    expect(await ustIdnrPruefen('fremd')).toMatchObject({ ok: false, code: 'kunde_nicht_gefunden' })
    expect(viesPruefen).not.toHaveBeenCalled()
  })
})

describe('Kunde löschen', () => {
  it('löscht den Kunden (AC-13)', async () => {
    expect(await kundeLoeschen('k1')).toEqual({ ok: true })
    expect(loeschen).toHaveBeenCalledWith('k1')
  })
  it('lehnt ab, solange eine Rechnung auf den Kunden verweist (AC-14)', async () => {
    loeschen.mockResolvedValue('rechnungen_vorhanden')
    expect(await kundeLoeschen('k1')).toMatchObject({ ok: false, code: 'rechnungen_vorhanden' })
  })
})
