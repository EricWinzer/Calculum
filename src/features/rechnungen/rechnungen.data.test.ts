import {
  kundenFuerAuswahl,
  LISTE_GRENZE,
  rechnungAusstellen,
  rechnungenListe,
  rechnungLaden,
} from './rechnungen.data'

const antwort = vi.fn()
const rpc = vi.fn()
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

const { DienstNichtErreichbar } = vi.hoisted(() => ({
  DienstNichtErreichbar: class DienstNichtErreichbar extends Error {},
}))

vi.mock('server-only', () => ({}))
vi.mock('@/lib/auth/zugang', () => ({
  angemeldetenNutzerHolen: async () => ({ id: 'konto-a' }),
  DienstNichtErreichbar,
}))
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ from: kette, rpc }) }))

const RECHNUNG = '0b7a3c2e-8c0e-4a55-9f0e-0a9d3f6b2c11'
const KUNDE = '5d1f0c3a-2b4e-4c6d-8e9f-0a1b2c3d4e5f'
const KENNUNG = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d'
const b = (wert: number) => BigInt(wert)

const daten = {
  kunde_id: KUNDE,
  rechnungsdatum: '2026-12-18',
  leistungsdatum: '2026-12-17',
  zahlungsziel: 14,
  positionen: [
    { beschreibung: 'Beratung', menge: b(1500), einheit: 'Std.', einzelpreis: b(1990), steuersatz: 19 as const },
    { beschreibung: 'Porto', menge: b(1), einheit: 'Stück', einzelpreis: b(5), steuersatz: 0 as const },
  ],
}

beforeEach(() => {
  vi.clearAllMocks()
  aufrufe.length = 0
  vi.spyOn(console, 'error').mockImplementation(() => {})
  antwort.mockReturnValue({ data: null, error: null, status: 200 })
})

describe('Rechnungen ausstellen (Aufruf der Datenbankfunktion)', () => {
  it('sendet Mengen und Preise als Text mit Punkt und nie das Konto (AC-7, Entscheidung 4)', async () => {
    rpc.mockResolvedValue({
      data: { ergebnis: 'erstellt', id: RECHNUNG, rechnungsnummer: '20260001' },
      error: null,
      status: 200,
    })
    expect(await rechnungAusstellen(daten, KENNUNG)).toEqual({ art: 'erstellt', id: RECHNUNG, rechnungsnummer: '20260001' })
    expect(rpc).toHaveBeenCalledWith('rechnung_ausstellen', {
      p_kunde_id: KUNDE,
      p_rechnungsdatum: '2026-12-18',
      p_leistungsdatum: '2026-12-17',
      p_zahlungsziel: 14,
      p_positionen: [
        { beschreibung: 'Beratung', menge: '1.500', einheit: 'Std.', einzelpreis: '19.90', steuersatz: 19 },
        { beschreibung: 'Porto', menge: '0.001', einheit: 'Stück', einzelpreis: '0.05', steuersatz: 0 },
      ],
      p_absendekennung: KENNUNG,
    })
    expect(JSON.stringify(rpc.mock.calls[0][1])).not.toContain('konto')
  })

  it('übersetzt die Antwort „bereits_vorhanden“ der Datenbankfunktion (Eindeutigkeit selbst: Datenbank)', async () => {
    rpc.mockResolvedValue({
      data: { ergebnis: 'bereits_vorhanden', id: RECHNUNG, rechnungsnummer: '20260001' },
      error: null,
      status: 200,
    })
    expect(await rechnungAusstellen(daten, KENNUNG)).toEqual({
      art: 'bereits_vorhanden',
      id: RECHNUNG,
      rechnungsnummer: '20260001',
    })
  })

  it('übersetzt Ablehnungen mit Grund und fehlenden Angaben (EC-4, EC-7)', async () => {
    rpc.mockResolvedValue({
      data: { ergebnis: 'abgelehnt', grund: 'firmendaten_unvollstaendig', fehlend: ['IBAN'] },
      error: null,
      status: 200,
    })
    expect(await rechnungAusstellen(daten, KENNUNG)).toEqual({
      art: 'abgelehnt',
      grund: 'firmendaten_unvollstaendig',
      fehlend: ['IBAN'],
    })
    rpc.mockResolvedValue({ data: { ergebnis: 'abgelehnt', grund: 'kunde_nicht_gefunden' }, error: null, status: 200 })
    expect(await rechnungAusstellen(daten, KENNUNG)).toEqual({ art: 'abgelehnt', grund: 'kunde_nicht_gefunden', fehlend: [] })
  })

  it('wirft bei einer unerwarteten Antwort, auch bei „nicht_angemeldet“', async () => {
    rpc.mockResolvedValue({ data: { ergebnis: 'abgelehnt', grund: 'nicht_angemeldet' }, error: null, status: 200 })
    await expect(rechnungAusstellen(daten, KENNUNG)).rejects.toMatchObject({ protokolliert: true })
    rpc.mockResolvedValue({ data: { ergebnis: 'erstellt', id: 'x', rechnungsnummer: '1' }, error: null, status: 200 })
    await expect(rechnungAusstellen(daten, KENNUNG)).rejects.toThrow()
  })

  it('meldet einen Ausfall als „Dienst nicht erreichbar“ und andere Fehler protokolliert (EC-3)', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: '' }, status: 0 })
    await expect(rechnungAusstellen(daten, KENNUNG)).rejects.toBeInstanceOf(DienstNichtErreichbar)
    rpc.mockResolvedValue({ data: null, error: { code: 'PGRST301' }, status: 503 })
    await expect(rechnungAusstellen(daten, KENNUNG)).rejects.toBeInstanceOf(DienstNichtErreichbar)
    rpc.mockResolvedValue({ data: null, error: { code: '42501' }, status: 403 })
    await expect(rechnungAusstellen(daten, KENNUNG)).rejects.toMatchObject({ protokolliert: true })
    expect(console.error).toHaveBeenCalledWith('[rechnungen] Ausstellen fehlgeschlagen:', '42501', 403)
  })
})

describe('Rechnungen lesen', () => {
  it('lädt die Liste neueste zuerst, Beträge als Text, und fragt eine Zeile mehr an (AC-1, Entscheidung 19)', async () => {
    const zeile = { id: RECHNUNG, rechnungsnummer: '20260001', empfaenger_name: 'A', rechnungsdatum: '2026-12-18', bruttosumme: '1.19' }
    antwort.mockReturnValue({ data: [zeile], error: null, status: 200 })
    expect(await rechnungenListe()).toEqual({ rechnungen: [zeile], gekuerzt: false })
    const schritte = aufrufe[0]
    expect(schritte[0]).toEqual(['from', 'rechnungen'])
    expect(schritte).toContainEqual(['select', 'id, rechnungsnummer, empfaenger_name, rechnungsdatum, bruttosumme::text'])
    expect(schritte).toContainEqual(['order', 'erstellt_am', { ascending: false }])
    expect(schritte).toContainEqual(['limit', 501])
  })

  it('zeigt höchstens 500 und meldet, dass es mehr gibt', async () => {
    const zeilen = Array.from({ length: LISTE_GRENZE + 1 }, (_, i) => ({ id: String(i) }))
    antwort.mockReturnValue({ data: zeilen, error: null, status: 200 })
    const { rechnungen, gekuerzt } = await rechnungenListe()
    expect(rechnungen).toHaveLength(500)
    expect(rechnungen[499]).toEqual({ id: '499' })
    expect(gekuerzt).toBe(true)
  })

  it('gibt für eine Kennung, die keine ist, nichts zurück und fragt die Datenbank nicht (AC-12)', async () => {
    expect(await rechnungLaden('../../x')).toBeNull()
    expect(aufrufe).toHaveLength(0)
  })

  it('gibt null zurück, wenn die Abfrage keine Zeile liefert (Fremdzugriff sperrt RLS in der Datenbank)', async () => {
    expect(await rechnungLaden(RECHNUNG)).toBeNull()
    expect(aufrufe[0]).toContainEqual(['eq', 'id', RECHNUNG])
    expect(aufrufe[0]).toContainEqual(['maybeSingle'])
  })

  it('lädt Positionen nach Nummer und Steuerzeilen absteigend, Beträge als Text', async () => {
    antwort.mockReturnValue({
      data: {
        id: RECHNUNG,
        positionen: [{ positionsnummer: 2 }, { positionsnummer: 10 }, { positionsnummer: 1 }],
        steuern: [{ steuersatz: 0 }, { steuersatz: 19 }, { steuersatz: 7 }],
      },
      error: null,
      status: 200,
    })
    const rechnung = await rechnungLaden(RECHNUNG)
    expect(rechnung?.positionen.map((p) => p.positionsnummer)).toEqual([1, 2, 10])
    expect(rechnung?.steuern.map((s) => s.steuersatz)).toEqual([19, 7, 0])
    const auswahl = aufrufe[0].find(([name]) => name === 'select')?.[1] as string
    expect(auswahl).toContain('bruttosumme::text')
    expect(auswahl).toContain('positionen:rechnungspositionen(positionsnummer, beschreibung, menge::text, einheit, einzelpreis::text, steuersatz, summe_netto::text)')
    expect(auswahl).toContain('steuern:rechnungssteuern(steuersatz, nettobetrag::text, steuerbetrag::text)')
    expect(auswahl).toContain('aussteller_iban')
    expect(auswahl).toContain('empfaenger_ust_idnr')
  })

  it('lädt Kunden für die Auswahl nur mit Kennung, Name und Ort, nach Name sortiert', async () => {
    antwort.mockReturnValue({
      data: [
        { id: '1', name: 'Zeta GmbH', ort: 'Köln' },
        { id: '2', name: 'Ärzte AG', ort: 'Bonn' },
        { id: '3', name: 'alpha', ort: 'Ulm' },
      ],
      error: null,
      status: 200,
    })
    expect((await kundenFuerAuswahl()).map((k) => k.name)).toEqual(['alpha', 'Ärzte AG', 'Zeta GmbH'])
    expect(aufrufe[0]).toContainEqual(['select', 'id, name, ort'])
  })

  it('meldet Ladefehler (EC-3)', async () => {
    antwort.mockReturnValue({ data: null, error: { code: 'XX000' }, status: 500 })
    await expect(rechnungenListe()).rejects.toBeInstanceOf(DienstNichtErreichbar)
    antwort.mockReturnValue({ data: null, error: { code: '42501' }, status: 403 })
    await expect(rechnungLaden(RECHNUNG)).rejects.toMatchObject({ protokolliert: true })
    await expect(kundenFuerAuswahl()).rejects.toMatchObject({ protokolliert: true })
  })
})
