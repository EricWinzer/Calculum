import { andereKundenMitNummer, kundeAendern, kundeAnlegen, kundeLaden, kundeLoeschen, kundenListe, pruefungSpeichern } from './kunden.data'

const antwort = vi.fn()
type Schritt = [string, ...any[]]
const aufrufe: Schritt[][] = []

// Ein Platzhalter für die Abfragekette von Supabase: Jeder Schritt wird gemerkt, am Ende antwortet `antwort`.
function kette(tabelle: string) {
  const schritte: Schritt[] = [['from', tabelle]]
  aufrufe.push(schritte)
  const baustein: object = new Proxy(
    {},
    {
      get: (_ziel, name) =>
        name === 'then'
          ? (erledigt: (wert: unknown) => unknown) => erledigt(antwort(tabelle, schritte))
          : (...args: unknown[]) => (schritte.push([String(name), ...args] as Schritt), baustein),
    },
  )
  return baustein
}

vi.mock('server-only', () => ({}))
vi.mock('@/lib/auth/zugang', () => ({
  angemeldetenNutzerHolen: async () => ({ id: 'konto-a' }),
  DienstNichtErreichbar: class DienstNichtErreichbar extends Error {},
}))
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ from: kette }) }))

const KUNDE = '0b7a3c2e-8c0e-4a55-9f0e-0a9d3f6b2c11'
const gueltig = {
  kundenart: 'unternehmen' as const, name: 'Muster GmbH', strasse: 'Weg 1', plz: '12345',
  ort: 'Stadt', land: 'DE', ust_idnr: null, email: null,
}

beforeEach(() => {
  vi.clearAllMocks()
  aufrufe.length = 0
  vi.spyOn(console, 'error').mockImplementation(() => {})
  antwort.mockReturnValue({ data: null, error: null, status: 200 })
})

describe('Kunden-Daten', () => {
  it('gibt für eine Kennung, die keine ist, nichts zurück und fragt die Datenbank nicht (AC-26)', async () => {
    expect(await kundeLaden('../../x')).toBeNull()
    expect(aufrufe).toHaveLength(0)
  })
  it('lädt die Liste mit den Prüfungen jedes Kunden (AC-1)', async () => {
    antwort.mockReturnValue({
      data: [{ id: 'k1', kundenart: 'unternehmen', name: 'A', ort: 'X', ust_idnr: 'DE1', ustidnr_pruefungen: [{ ergebnis: 'gueltig' }] }],
      error: null,
      status: 200,
    })
    expect(await kundenListe()).toEqual([
      { id: 'k1', kundenart: 'unternehmen', name: 'A', ort: 'X', ust_idnr: 'DE1', pruefungen: [{ ergebnis: 'gueltig' }] },
    ])
  })
  it('schreibt beim Ändern nie die Kundenart oder das Konto (AC-10)', async () => {
    antwort.mockReturnValue({ data: { id: KUNDE }, error: null, status: 200 })
    expect(await kundeAendern(KUNDE, gueltig)).toBe(true)
    const schreiben = aufrufe[0].find(([name]) => name === 'update')
    expect(schreiben?.[1]).not.toHaveProperty('kundenart')
    expect(schreiben?.[1]).not.toHaveProperty('konto_id')
  })
  it('meldet beim Ändern eines fehlenden Kunden false (EC-3)', async () => {
    expect(await kundeAendern(KUNDE, gueltig)).toBe(false)
  })
  it('legt das Konto beim Anlegen nicht selbst fest (AC-26)', async () => {
    antwort.mockReturnValue({ data: { id: KUNDE }, error: null, status: 201 })
    await kundeAnlegen(gueltig)
    expect(aufrufe[0].find(([name]) => name === 'insert')?.[1]).not.toHaveProperty('konto_id')
  })
  it('übersetzt die Ablehnung durch einen Fremdschlüssel beim Löschen (AC-14)', async () => {
    antwort.mockReturnValue({ data: null, error: { code: '23503' }, status: 409 })
    expect(await kundeLoeschen(KUNDE)).toBe('rechnungen_vorhanden')
  })
  it('behandelt eine Kennung, die keine ist, beim Löschen wie einen gelöschten Kunden', async () => {
    expect(await kundeLoeschen('nix')).toBe('geloescht')
    expect(aufrufe).toHaveLength(0)
  })
  it('erkennt eine zweite Prüfung in derselben Sekunde und einen fehlenden Kunden (EC-2, EC-3)', async () => {
    const eintrag = { kundeId: KUNDE, nummer: 'DE123456789', ergebnis: 'gueltig' as const, grund: null }
    antwort.mockReturnValue({ data: null, error: { code: '23505' }, status: 409 })
    expect(await pruefungSpeichern(eintrag)).toBe('doppelt')
    antwort.mockReturnValue({ data: null, error: { code: '23503' }, status: 409 })
    expect(await pruefungSpeichern(eintrag)).toBe('kunde_fehlt')
    antwort.mockReturnValue({ data: null, error: null, status: 201 })
    expect(await pruefungSpeichern(eintrag)).toBe('gespeichert')
  })
  it('nennt die Namen anderer Kunden mit derselben USt-IdNr. und schließt den eigenen aus (AC-12)', async () => {
    antwort.mockReturnValue({ data: [{ name: 'Filiale Nord' }, { name: 'Filiale Süd' }], error: null, status: 200 })
    expect(await andereKundenMitNummer(KUNDE, 'DE123456789')).toEqual(['Filiale Nord', 'Filiale Süd'])
    const schritte = aufrufe[0]
    expect(schritte).toContainEqual(['eq', 'ust_idnr', 'DE123456789'])
    expect(schritte).toContainEqual(['neq', 'id', KUNDE])
    antwort.mockReturnValue({ data: [], error: null, status: 200 })
    expect(await andereKundenMitNummer(KUNDE, 'DE123456789')).toEqual([])
    antwort.mockReturnValue({ data: null, error: { code: '42501' }, status: 403 })
    await expect(andereKundenMitNummer(KUNDE, 'DE123456789')).rejects.toThrow('fehlgeschlagen')
  })
  it('meldet unerwartete Fehler und gibt Dienstausfälle als solche weiter (EC-1)', async () => {
    antwort.mockReturnValue({ data: null, error: { code: 'XX000' }, status: 500 })
    await expect(kundenListe()).rejects.toThrow()
    antwort.mockReturnValue({ data: null, error: { code: '42501' }, status: 403 })
    await expect(pruefungSpeichern({ kundeId: KUNDE, nummer: 'DE1', ergebnis: 'gueltig', grund: null })).rejects.toThrow('fehlgeschlagen')
    // BUG-15: Der Fehler trägt die Marke, dass die Datenschicht ihn schon protokolliert hat.
    await expect(pruefungSpeichern({ kundeId: KUNDE, nummer: 'DE1', ergebnis: 'gueltig', grund: null })).rejects.toMatchObject({ protokolliert: true })
  })
})
