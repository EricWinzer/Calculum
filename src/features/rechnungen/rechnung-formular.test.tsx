import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RechnungFormular } from './rechnung-formular'

const mocks = vi.hoisted(() => ({ push: vi.fn(), erstellen: vi.fn(), erfolg: vi.fn() }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
  unstable_rethrow: (ursache: unknown) => {
    if (ursache instanceof Error && ursache.message === 'NEXT_REDIRECT') throw ursache
  },
}))
vi.mock('sonner', () => ({ toast: { success: mocks.erfolg } }))
vi.mock('./rechnungen.actions', () => ({ rechnungErstellen: mocks.erstellen }))

const NBSP = ' '
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const K1 = '6f1c2b8e-3d4a-4b5c-9d6e-7f8091a2b3c4'
const K2 = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d'
const KUNDEN = [
  { id: K1, name: 'Muster GmbH', ort: 'Köln' },
  { id: K2, name: 'Erika Mustermann', ort: 'Bonn' },
]
const HEUTE = '2026-12-18'
const RECHNUNG_ID = '11111111-2222-4333-8444-555555555555'
const ERSTELLT = { ok: true, id: RECHNUNG_ID, rechnungsnummer: '20260001' }
const DIENSTFEHLER = {
  ok: false,
  code: 'dienst_nicht_erreichbar',
  meldung: 'Die Rechnung konnte nicht gespeichert werden. Bitte erneut versuchen.',
}
// Was das Formular nach ausfuellen() an die Action gibt: die Rohwerte, nichts Berechnetes (AC-7).
const EINGABE = {
  kunde_id: K1,
  rechnungsdatum: HEUTE,
  leistungsdatum: HEUTE,
  zahlungsziel: '14',
  positionen: [{ beschreibung: 'Beratung', menge: '2', einheit: 'Stück', einzelpreis: '100,00', steuersatz: '19' }],
}

const zeigen = () => render(<RechnungFormular kunden={KUNDEN} heute={HEUTE} />)

const formular = () => document.querySelector('form') as HTMLFormElement
// Der Knopf im Formular; während der Dialog offen ist, blendet Base UI den Rest der Seite für Hilfsmittel aus.
const erstellenKnopf = () => within(formular()).getByRole('button', { name: 'Rechnung erstellen', hidden: true })
const eingabe = (label: string) => screen.getByLabelText(label) as HTMLInputElement
const eintragen = (label: string, wert: string) => fireEvent.change(eingabe(label), { target: { value: wert } })
const position = () => screen.getByRole('group', { name: 'Position 1' })
const positionsfeld = (label: string) => within(position()).getByLabelText(label) as HTMLInputElement
const positionEintragen = (label: string, wert: string) =>
  fireEvent.change(positionsfeld(label), { target: { value: wert } })
const kundenfeld = () => screen.getByLabelText('Kunde')
const kundenanzeige = () => kundenfeld().querySelector('[data-slot="select-value"]')?.textContent
// Die Meldung über den Knöpfen; Feldfehler haben ebenfalls die Rolle „alert“.
const hinweis = () =>
  waitFor(() => {
    const element = document.querySelector<HTMLElement>('[data-slot="alert"]')
    expect(element).toHaveAttribute('role', 'alert')
    return element as HTMLElement
  })

// Ohne user-event: ein Klick besteht aus Zeiger- und Mausereignissen, die Base UI auswertet.
const klicken = async (element: Element) => {
  await act(async () => {
    fireEvent.pointerDown(element, { pointerType: 'mouse' })
    fireEvent.mouseDown(element)
    fireEvent.pointerUp(element, { pointerType: 'mouse' })
    fireEvent.mouseUp(element)
    fireEvent.click(element)
  })
}

const kundeWaehlen = async (name: string) => {
  fireEvent.click(kundenfeld())
  const option = await screen.findByRole('option', { name })
  fireEvent.pointerDown(option, { pointerType: 'mouse' })
  fireEvent.click(option)
  await waitFor(() => expect(screen.queryByRole('option', { name })).not.toBeInTheDocument())
}

const ausfuellen = async () => {
  await kundeWaehlen('Muster GmbH, Köln')
  positionEintragen('Beschreibung', 'Beratung')
  positionEintragen('Menge', '2')
  positionEintragen('Einzelpreis netto (€)', '100,00')
}

const absenden = async () => {
  await act(async () => {
    fireEvent.submit(formular())
  })
}

// Formular gültig absenden und im Dialog bestätigen.
const bestaetigen = async () => {
  await absenden()
  const dialog = await screen.findByRole('alertdialog')
  await klicken(within(dialog).getByRole('button', { name: 'Rechnung erstellen' }))
  return dialog
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('Formular „Rechnung schreiben“', () => {
  it('belegt Datum, Zahlungsziel und die erste Position vor (AC-3)', () => {
    zeigen()
    expect(eingabe('Rechnungsdatum').value).toBe(HEUTE)
    expect(eingabe('Leistungsdatum').value).toBe(HEUTE)
    expect(eingabe('Zahlungsziel in Tagen').value).toBe('14')
    expect(kundenanzeige()).toBe('Kunden wählen')
    expect(screen.getAllByRole('group', { name: /^Position \d+$/ })).toHaveLength(1)
    expect(positionsfeld('Einheit').value).toBe('Stück')
    expect(positionsfeld('Steuersatz').querySelector('[data-slot="select-value"]')?.textContent).toBe('19 %')
    expect(screen.getByRole('link', { name: 'Abbrechen' })).toHaveAttribute('href', '/rechnungen')
  })

  it('lässt das Leistungsdatum dem Rechnungsdatum folgen, bis es selbst geändert wird (AC-3)', () => {
    zeigen()
    eintragen('Rechnungsdatum', '2026-12-01')
    expect(eingabe('Leistungsdatum').value).toBe('2026-12-01')

    eintragen('Leistungsdatum', '2026-11-30')
    eintragen('Rechnungsdatum', '2026-12-05')
    expect(eingabe('Leistungsdatum').value).toBe('2026-11-30')
    expect(eingabe('Rechnungsdatum').value).toBe('2026-12-05')
  })

  it('zeigt bei fehlenden Angaben keinen Dialog, markiert die Felder und sendet nichts (AC-6)', async () => {
    zeigen()
    await absenden()

    expect(await screen.findByText('Bitte einen Kunden wählen.')).toBeInTheDocument()
    expect(kundenfeld()).toHaveAttribute('aria-invalid', 'true')
    expect(positionsfeld('Beschreibung')).toHaveAttribute('aria-invalid', 'true')
    expect(within(position()).getByText('Bitte eine Beschreibung eingeben.')).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(mocks.erstellen).not.toHaveBeenCalled()
  })

  it('fragt im Dialog nach und sendet erst nach der Bestätigung, mit einer UUID-v4-Kennung (Entscheidung 17)', async () => {
    mocks.erstellen.mockResolvedValue(ERSTELLT)
    zeigen()
    await ausfuellen()
    await absenden()

    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent('Rechnung erstellen?')
    expect(dialog).toHaveTextContent('Muster GmbH')
    // 2 × 100,00 € + 19 % = 238,00 €
    expect(dialog.textContent).toContain(`238,00${NBSP}€`)
    expect(dialog).toHaveTextContent('Danach lässt sich die Rechnung nicht mehr ändern oder löschen.')
    expect(mocks.erstellen).not.toHaveBeenCalled()

    await klicken(within(dialog).getByRole('button', { name: 'Zurück zum Formular' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(mocks.erstellen).not.toHaveBeenCalled()

    await bestaetigen()
    await waitFor(() => expect(mocks.erstellen).toHaveBeenCalledTimes(1))
    const [werte, kennung] = mocks.erstellen.mock.calls[0]
    expect(werte).toEqual(EINGABE)
    expect(kennung).toMatch(UUID_V4)
  })

  it('meldet die erstellte Rechnung und öffnet sie (AC-7)', async () => {
    mocks.erstellen.mockResolvedValue(ERSTELLT)
    zeigen()
    await ausfuellen()
    await bestaetigen()

    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith(`/rechnungen/${RECHNUNG_ID}`))
    expect(mocks.erfolg).toHaveBeenCalledWith('Rechnung 20260001 erstellt')
  })

  it('bietet bei einem Ausfall „Erneut versuchen“ mit denselben Eingaben und derselben Kennung an (EC-3)', async () => {
    mocks.erstellen.mockResolvedValueOnce(DIENSTFEHLER).mockResolvedValueOnce(ERSTELLT)
    zeigen()
    await ausfuellen()
    await bestaetigen()

    const meldung = await hinweis()
    expect(meldung).toHaveTextContent(DIENSTFEHLER.meldung)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    // Die Eingaben stehen noch da.
    expect(positionsfeld('Beschreibung').value).toBe('Beratung')
    expect(positionsfeld('Menge').value).toBe('2')
    expect(kundenanzeige()).toBe('Muster GmbH, Köln')
    expect(mocks.push).not.toHaveBeenCalled()

    // „Erneut versuchen“ fragt wie das erste Mal im Dialog nach; gesendet wird erst nach der Bestätigung.
    await klicken(within(meldung).getByRole('button', { name: 'Erneut versuchen' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(mocks.erstellen).toHaveBeenCalledTimes(1)
    await klicken(within(dialog).getByRole('button', { name: 'Rechnung erstellen' }))
    await waitFor(() => expect(mocks.erstellen).toHaveBeenCalledTimes(2))
    expect(mocks.erstellen.mock.calls[1]).toEqual(mocks.erstellen.mock.calls[0])
    expect(mocks.erstellen.mock.calls[1][0]).toEqual(EINGABE)
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith(`/rechnungen/${RECHNUNG_ID}`))
  })

  it('stellt nach „Erneut versuchen“ geänderte Eingaben nur nach dem Dialog mit den neuen Werten aus (AC-7)', async () => {
    mocks.erstellen.mockResolvedValueOnce(DIENSTFEHLER).mockResolvedValueOnce(ERSTELLT)
    zeigen()
    await ausfuellen()
    await bestaetigen()
    const meldung = await hinweis()

    fireEvent.change(positionsfeld('Beschreibung'), { target: { value: 'Geändert' } })
    await klicken(within(meldung).getByRole('button', { name: 'Erneut versuchen' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(mocks.erstellen).toHaveBeenCalledTimes(1)
    await klicken(within(dialog).getByRole('button', { name: 'Rechnung erstellen' }))
    await waitFor(() => expect(mocks.erstellen).toHaveBeenCalledTimes(2))
    expect(mocks.erstellen.mock.calls[1][0].positionen[0].beschreibung).toBe('Geändert')
    expect(mocks.erstellen.mock.calls[1][1]).toBe(mocks.erstellen.mock.calls[0][1])
  })

  it('zeigt beim Wiederholen mit ungültigen Eingaben keinen Dialog, sondern markiert das Feld (AC-6)', async () => {
    mocks.erstellen.mockResolvedValueOnce(DIENSTFEHLER)
    zeigen()
    await ausfuellen()
    await bestaetigen()
    const meldung = await hinweis()

    fireEvent.change(positionsfeld('Beschreibung'), { target: { value: '' } })
    await klicken(within(meldung).getByRole('button', { name: 'Erneut versuchen' }))

    await waitFor(() => expect(positionsfeld('Beschreibung')).toHaveAttribute('aria-invalid', 'true'))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(mocks.erstellen).toHaveBeenCalledTimes(1)
  })

  it('sperrt „Erneut versuchen“ wie den Hauptknopf, wenn die Bruttosumme über der Grenze liegt (EC-7)', async () => {
    mocks.erstellen.mockResolvedValueOnce(DIENSTFEHLER)
    zeigen()
    await ausfuellen()
    await bestaetigen()
    await hinweis()

    positionEintragen('Menge', '99999,999')
    positionEintragen('Einzelpreis netto (€)', '999999,99')

    const wiederholen = () => screen.getByRole('button', { name: 'Erneut versuchen' })
    await waitFor(() => expect(wiederholen()).toBeDisabled())
    expect(wiederholen()).toHaveAttribute('aria-describedby', 'summen-fehler')
    await klicken(wiederholen())
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(mocks.erstellen).toHaveBeenCalledTimes(1)
  })

  it('behandelt einen geworfenen Fehler der Action wie einen Ausfall (EC-3)', async () => {
    mocks.erstellen.mockRejectedValue(new Error('Netz weg'))
    zeigen()
    await ausfuellen()
    await bestaetigen()

    const meldung = await hinweis()
    expect(meldung).toHaveTextContent(DIENSTFEHLER.meldung)
    expect(within(meldung).getByRole('button', { name: 'Erneut versuchen' })).toBeEnabled()
  })

  it('sperrt die Knöpfe, solange die Anfrage läuft: genau ein Aufruf (EC-2)', async () => {
    mocks.erstellen.mockReturnValue(new Promise(() => {}))
    zeigen()
    await ausfuellen()
    const dialog = await bestaetigen()

    const laufend = await within(dialog).findByRole('button', { name: 'Erstelle …' })
    expect(laufend).toBeDisabled()
    expect(within(dialog).getByRole('button', { name: 'Zurück zum Formular' })).toBeDisabled()
    expect(erstellenKnopf()).toBeDisabled()

    await klicken(laufend)
    await absenden()
    expect(mocks.erstellen).toHaveBeenCalledTimes(1)
  })

  it('leert die Auswahl, wenn der Kunde nicht mehr existiert, ohne „Erneut versuchen“ (EC-4)', async () => {
    const meldungstext = 'Dieser Kunde existiert nicht mehr. Bitte einen anderen Kunden wählen.'
    mocks.erstellen.mockResolvedValue({ ok: false, code: 'kunde_nicht_gefunden', meldung: meldungstext })
    zeigen()
    await ausfuellen()
    await bestaetigen()

    expect(await screen.findByText(meldungstext)).toBeInTheDocument()
    expect(kundenfeld()).toHaveAttribute('aria-invalid', 'true')
    expect(kundenfeld()).toHaveAttribute('aria-describedby', 'kunde_id-fehler')
    expect(document.getElementById('kunde_id-fehler')).toHaveTextContent(meldungstext)
    expect(kundenanzeige()).toBe('Kunden wählen')
    expect(await hinweis()).toHaveTextContent('Bitte die markierten Felder prüfen.')
    expect(screen.queryByRole('button', { name: 'Erneut versuchen' })).not.toBeInTheDocument()
    expect(positionsfeld('Beschreibung').value).toBe('Beratung')
  })

  it('nennt unvollständige Firmendaten mit Link, ohne „Erneut versuchen“ (EC-4)', async () => {
    const meldungstext = 'Die Firmendaten sind unvollständig. Es fehlen: IBAN.'
    mocks.erstellen.mockResolvedValue({
      ok: false,
      code: 'firmendaten_unvollstaendig',
      meldung: meldungstext,
      fehlend: ['IBAN'],
    })
    zeigen()
    await ausfuellen()
    await bestaetigen()

    const meldung = await hinweis()
    expect(meldung).toHaveTextContent(meldungstext)
    expect(within(meldung).getByRole('link', { name: 'Zu den Firmendaten' })).toHaveAttribute('href', '/firmendaten')
    expect(within(meldung).queryByRole('button', { name: 'Erneut versuchen' })).not.toBeInTheDocument()
    expect(mocks.push).not.toHaveBeenCalled()
  })

  it('markiert Felder, die der Server ablehnt (AC-6)', async () => {
    mocks.erstellen.mockResolvedValue({
      ok: false,
      code: 'eingabe_ungueltig',
      meldung: 'Bitte die markierten Felder prüfen.',
      feldfehler: { 'positionen.0.menge': 'Höchstens 99.999,999.' },
    })
    zeigen()
    await ausfuellen()
    await bestaetigen()

    expect(await within(position()).findByText('Höchstens 99.999,999.')).toBeInTheDocument()
    expect(positionsfeld('Menge')).toHaveAttribute('aria-invalid', 'true')
    expect(await hinweis()).toHaveTextContent('Bitte die markierten Felder prüfen.')
    expect(screen.queryByRole('button', { name: 'Erneut versuchen' })).not.toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('zeigt eine Ablehnung ohne Wiederholen, z. B. bei vollem Nummernkreis', async () => {
    const meldungstext = 'Für dieses Rechnungsjahr sind alle 9999 Rechnungsnummern vergeben.'
    mocks.erstellen.mockResolvedValue({ ok: false, code: 'nummernkreis_voll', meldung: meldungstext })
    zeigen()
    await ausfuellen()
    await bestaetigen()

    const meldung = await hinweis()
    expect(meldung).toHaveTextContent(meldungstext)
    expect(within(meldung).queryByRole('button')).not.toBeInTheDocument()
    expect(within(meldung).queryByRole('link')).not.toBeInTheDocument()
  })

  it('sperrt „Rechnung erstellen“, wenn die Bruttosumme über der Grenze liegt (EC-7)', async () => {
    zeigen()
    expect(erstellenKnopf()).toBeEnabled()
    positionEintragen('Menge', '99999,999')
    positionEintragen('Einzelpreis netto (€)', '999999,99')

    await waitFor(() => expect(erstellenKnopf()).toBeDisabled())
    expect(erstellenKnopf()).toHaveAttribute('aria-describedby', 'summen-fehler')
    expect(document.getElementById('summen-fehler')).toBeInTheDocument()
  })

  it('vergibt je geöffnetem Formular eine eigene Kennung', async () => {
    mocks.erstellen.mockResolvedValue(DIENSTFEHLER)
    const { unmount } = zeigen()
    await ausfuellen()
    await bestaetigen()
    await waitFor(() => expect(mocks.erstellen).toHaveBeenCalledTimes(1))
    unmount()

    zeigen()
    await ausfuellen()
    await bestaetigen()
    await waitFor(() => expect(mocks.erstellen).toHaveBeenCalledTimes(2))
    const [erste, zweite] = mocks.erstellen.mock.calls.map(([, kennung]) => kennung)
    expect(zweite).toMatch(UUID_V4)
    expect(zweite).not.toBe(erste)
  })
})
