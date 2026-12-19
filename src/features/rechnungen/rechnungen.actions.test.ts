import { redirect } from 'next/navigation'
import { rechnungErstellen } from './rechnungen.actions'

const nutzerHolen = vi.fn()
const ausstellen = vi.fn()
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
vi.mock('./rechnungen.data', () => ({ rechnungAusstellen: (...a: unknown[]) => ausstellen(...a) }))

const KUNDE = '5d1f0c3a-2b4e-4c6d-8e9f-0a1b2c3d4e5f'
const KENNUNG = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d'
const RECHNUNG = '0b7a3c2e-8c0e-4a55-9f0e-0a9d3f6b2c11'
const NBSP = ' '

const position = (werte: Partial<Record<string, string>> = {}) => ({
  beschreibung: 'Beratung',
  menge: '1,5',
  einheit: 'Std.',
  einzelpreis: '19,90',
  steuersatz: '19',
  ...werte,
})
const eingabe = (werte: Record<string, unknown> = {}) => ({
  kunde_id: KUNDE,
  rechnungsdatum: '2026-12-18',
  leistungsdatum: '2026-12-18',
  zahlungsziel: '14',
  positionen: [position()],
  ...werte,
})

beforeEach(() => {
  vi.clearAllMocks()
  nutzerHolen.mockResolvedValue({ id: 'konto-a' })
  ausstellen.mockResolvedValue({ art: 'erstellt', id: RECHNUNG, rechnungsnummer: '20260001' })
})

describe('Rechnung erstellen', () => {
  it('prüft erneut, rechnet nichts vom Browser nach und liefert Kennung und Nummer (AC-7)', async () => {
    const ergebnis = await rechnungErstellen(eingabe({ positionen: [position({ beschreibung: '  Beratung  ' })] }), KENNUNG)
    expect(ergebnis).toEqual({ ok: true, id: RECHNUNG, rechnungsnummer: '20260001' })
    expect(ausstellen).toHaveBeenCalledWith(
      {
        kunde_id: KUNDE,
        rechnungsdatum: '2026-12-18',
        leistungsdatum: '2026-12-18',
        zahlungsziel: 14,
        positionen: [{ beschreibung: 'Beratung', menge: BigInt(1500), einheit: 'Std.', einzelpreis: BigInt(1990), steuersatz: 19 }],
      },
      KENNUNG,
    )
    expect(neuLaden).toHaveBeenCalledWith('/rechnungen')
  })

  it('behandelt die Antwort „bereits_vorhanden“ wie „erstellt“ (Eindeutigkeit selbst: Datenbank)', async () => {
    ausstellen.mockResolvedValue({ art: 'bereits_vorhanden', id: RECHNUNG, rechnungsnummer: '20260001' })
    expect(await rechnungErstellen(eingabe(), KENNUNG)).toEqual({ ok: true, id: RECHNUNG, rechnungsnummer: '20260001' })
    expect(await rechnungErstellen(eingabe(), KENNUNG)).toEqual({ ok: true, id: RECHNUNG, rechnungsnummer: '20260001' })
    expect(ausstellen.mock.calls.map(([, kennung]) => kennung)).toEqual([KENNUNG, KENNUNG])
  })

  it('speichert bei ungültigen Angaben nichts und nennt jedes Feld mit Pfad (AC-6)', async () => {
    const ergebnis = await rechnungErstellen(
      eingabe({ kunde_id: '', zahlungsziel: '91', positionen: [position(), position({ menge: '1.5', einzelpreis: '' })] }),
      KENNUNG,
    )
    expect(ergebnis).toEqual({
      ok: false,
      code: 'eingabe_ungueltig',
      meldung: 'Bitte die markierten Felder prüfen.',
      feldfehler: {
        kunde_id: 'Bitte einen Kunden wählen.',
        zahlungsziel: 'Zahlungsziel in ganzen Tagen von 0 bis 90 eingeben.',
        'positionen.1.menge': 'Menge als Zahl größer 0 eingeben, höchstens drei Nachkommastellen, z. B. 1,5.',
        'positionen.1.einzelpreis': 'Betrag mit Komma eingeben, z. B. 19,90.',
      },
    })
    expect(ausstellen).not.toHaveBeenCalled()
  })

  it('lehnt eine fehlende oder falsche Absendekennung ab, ohne zu speichern', async () => {
    expect(await rechnungErstellen(eingabe(), 'abc')).toMatchObject({ ok: false, code: 'eingabe_ungueltig', feldfehler: {} })
    expect(await rechnungErstellen(eingabe(), undefined)).toMatchObject({ ok: false, code: 'eingabe_ungueltig' })
    expect(ausstellen).not.toHaveBeenCalled()
  })

  it('lehnt eine zu große Bruttosumme ab, bevor die Datenbank gefragt wird (EC-7)', async () => {
    const ergebnis = await rechnungErstellen(
      eingabe({ positionen: [position({ menge: '99999,999', einzelpreis: '999999,99' })] }),
      KENNUNG,
    )
    expect(ergebnis).toEqual({
      ok: false,
      code: 'summe_zu_gross',
      meldung: `Die Bruttosumme darf 99.999.999,99${NBSP}€ nicht übersteigen.`,
    })
    expect(ausstellen).not.toHaveBeenCalled()
  })

  it('nennt bei unvollständigen Firmendaten die fehlenden Angaben (EC-4)', async () => {
    ausstellen.mockResolvedValue({ art: 'abgelehnt', grund: 'firmendaten_unvollstaendig', fehlend: ['Firmenname', 'IBAN'] })
    expect(await rechnungErstellen(eingabe(), KENNUNG)).toEqual({
      ok: false,
      code: 'firmendaten_unvollstaendig',
      meldung: 'Die Firmendaten sind unvollständig. Es fehlen: Firmenname, IBAN.',
      fehlend: ['Firmenname', 'IBAN'],
    })
    expect(neuLaden).not.toHaveBeenCalled()
  })

  it('übersetzt einen gelöschten oder fremden Kunden und einen vollen Nummernkreis (EC-4, AC-12)', async () => {
    ausstellen.mockResolvedValue({ art: 'abgelehnt', grund: 'kunde_nicht_gefunden', fehlend: [] })
    expect(await rechnungErstellen(eingabe(), KENNUNG)).toEqual({
      ok: false,
      code: 'kunde_nicht_gefunden',
      meldung: 'Dieser Kunde existiert nicht mehr. Bitte einen anderen Kunden wählen.',
    })
    ausstellen.mockResolvedValue({ art: 'abgelehnt', grund: 'nummernkreis_voll', fehlend: [] })
    expect(await rechnungErstellen(eingabe(), KENNUNG)).toMatchObject({ ok: false, code: 'nummernkreis_voll' })
    ausstellen.mockResolvedValue({ art: 'abgelehnt', grund: 'eingabe_ungueltig', fehlend: [] })
    expect(await rechnungErstellen(eingabe(), KENNUNG)).toMatchObject({ ok: false, code: 'eingabe_ungueltig', feldfehler: {} })
  })

  it('meldet einen Ausfall mit „Erneut versuchen“-Text, ohne doppelt zu protokollieren (EC-3)', async () => {
    const protokoll = vi.spyOn(console, 'error').mockImplementation(() => {})
    ausstellen.mockRejectedValue(new DienstNichtErreichbar())
    const dienst = {
      ok: false,
      code: 'dienst_nicht_erreichbar',
      meldung: 'Die Rechnung konnte nicht gespeichert werden. Bitte erneut versuchen.',
    }
    expect(await rechnungErstellen(eingabe(), KENNUNG)).toEqual(dienst)
    ausstellen.mockRejectedValue(Object.assign(new Error('x'), { protokolliert: true }))
    expect(await rechnungErstellen(eingabe(), KENNUNG)).toEqual(dienst)
    expect(protokoll).not.toHaveBeenCalled()
    protokoll.mockRestore()
  })

  it('behandelt einen unerwarteten Fehler wie einen Ausfall und protokolliert ihn einmal ohne Inhalte', async () => {
    const protokoll = vi.spyOn(console, 'error').mockImplementation(() => {})
    ausstellen.mockRejectedValue(new TypeError('kaputt'))
    expect(await rechnungErstellen(eingabe(), KENNUNG)).toMatchObject({ ok: false, code: 'dienst_nicht_erreichbar' })
    expect(protokoll).toHaveBeenCalledTimes(1)
    expect(protokoll).toHaveBeenCalledWith('[rechnungen] Erstellen fehlgeschlagen:', 'TypeError')
    protokoll.mockRestore()
  })

  it('leitet ohne Anmeldung zur Anmeldeseite und ändert nichts', async () => {
    nutzerHolen.mockImplementation(() => {
      redirect('/anmelden')
    })
    await expect(rechnungErstellen(eingabe(), KENNUNG)).rejects.toMatchObject({
      digest: expect.stringContaining('NEXT_REDIRECT'),
    })
    expect(ausstellen).not.toHaveBeenCalled()
  })
})
