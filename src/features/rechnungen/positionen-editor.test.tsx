import { zodResolver } from '@hookform/resolvers/zod'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { FormProvider, useForm } from 'react-hook-form'
import { PositionenEditor } from './positionen-editor'
import {
  LEERE_POSITION,
  rechnungSchema,
  rechnungStart,
  type PositionEingabe,
  type RechnungEingabe,
  type Rechnungsdaten,
} from './rechnung.schema'

const NBSP = '\u00a0'
const euro = (text: string) => `${text}${NBSP}€`
const KUNDE = '6f1c2b8e-3d4a-4b5c-9d6e-7f8091a2b3c4'
const START = rechnungStart('2026-12-18')

// Kleine Hülle wie das spätere Formular: FormProvider mit dem Schema im Resolver.
function Huelle({ startwerte, absenden }: { startwerte: RechnungEingabe; absenden: (daten: Rechnungsdaten) => void }) {
  const formular = useForm<RechnungEingabe, unknown, Rechnungsdaten>({
    defaultValues: startwerte,
    resolver: zodResolver(rechnungSchema),
  })
  return (
    <FormProvider {...formular}>
      <form noValidate onSubmit={formular.handleSubmit(absenden)}>
        <PositionenEditor />
        <button type="submit">Absenden</button>
      </form>
    </FormProvider>
  )
}

function zeigen(startwerte: RechnungEingabe = START) {
  const absenden = vi.fn()
  render(<Huelle startwerte={startwerte} absenden={absenden} />)
  return absenden
}

const position = (nummer: number) => screen.getByRole('group', { name: `Position ${nummer}` })
const positionen = () => screen.queryAllByRole('group', { name: /^Position \d+$/ })
const feld = (nummer: number, label: string) => within(position(nummer)).getByLabelText(label) as HTMLInputElement
const eintragen = (nummer: number, label: string, wert: string) =>
  fireEvent.change(feld(nummer, label), { target: { value: wert } })
const summe = (nummer: number) => within(position(nummer)).getByText('Summe netto').nextElementSibling?.textContent
const hinzufuegen = () => screen.getByRole('button', { name: 'Position hinzufügen' })
const entfernenKnopf = (nummer: number) => screen.getByRole('button', { name: `Position ${nummer} entfernen` })
const absendenKlicken = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Absenden' }))
  })
}
// Auswahlfeld öffnen und einen Satz anklicken; die Liste liegt außerhalb der Position (Portal).
const steuersatzWaehlen = async (nummer: number, satz: string) => {
  fireEvent.click(feld(nummer, 'Steuersatz'))
  const option = await screen.findByRole('option', { name: satz })
  // Base UI nimmt einen Mausklick nur an, wenn er auf dem Eintrag begonnen hat.
  fireEvent.pointerDown(option, { pointerType: 'mouse' })
  fireEvent.click(option)
}
const mitPositionen = (anzahl: number): RechnungEingabe => ({
  ...START,
  positionen: Array.from({ length: anzahl }, () => ({ ...LEERE_POSITION })),
})
const ausgefuellt = (p: Partial<PositionEingabe>): PositionEingabe => ({ ...LEERE_POSITION, ...p })

// Feld-Werte einer Position in fester Reihenfolge.
function werte(nummer: number) {
  return {
    beschreibung: feld(nummer, 'Beschreibung').value,
    menge: feld(nummer, 'Menge').value,
    einheit: feld(nummer, 'Einheit').value,
    einzelpreis: feld(nummer, 'Einzelpreis netto (€)').value,
    // Angezeigter Wert des Auswahlfelds, ohne das Pfeilsymbol daneben.
    steuersatz: feld(nummer, 'Steuersatz').querySelector('[data-slot="select-value"]')?.textContent,
  }
}

const LEER = { beschreibung: '', menge: '', einheit: 'Stück', einzelpreis: '', steuersatz: '19 %' }

describe('Positionen-Editor', () => {
  it('startet mit einer leeren Position, Vorbelegung Stück und 19 %, Entfernen gesperrt (AC-4)', () => {
    zeigen()
    expect(positionen()).toHaveLength(1)
    expect(werte(1)).toEqual(LEER)
    expect(summe(1)).toBe('–')
    expect(entfernenKnopf(1)).toBeDisabled()
    expect(hinzufuegen()).toBeEnabled()
    expect(screen.queryByText('Höchstens 50 Positionen.')).not.toBeInTheDocument()
  })

  it('fügt eine Position mit denselben Vorbelegungen an; dann lässt sich jede entfernen (AC-4)', () => {
    zeigen()
    eintragen(1, 'Beschreibung', 'Beratung')
    fireEvent.click(hinzufuegen())

    expect(positionen()).toHaveLength(2)
    expect(werte(1)).toEqual({ ...LEER, beschreibung: 'Beratung' })
    expect(werte(2)).toEqual(LEER)
    expect(entfernenKnopf(1)).toBeEnabled()
    expect(entfernenKnopf(2)).toBeEnabled()
    // Die angehängte Position ist eine Kopie: Ändern lässt die Vorbelegung unberührt.
    eintragen(2, 'Einheit', 'Std.')
    expect(LEERE_POSITION.einheit).toBe('Stück')
  })

  it('entfernt genau die gewählte Position, die anderen behalten ihre Werte (AC-4)', async () => {
    zeigen({
      ...START,
      positionen: [
        ausgefuellt({ beschreibung: 'Beratung', menge: '2', einzelpreis: '100' }),
        ausgefuellt({ beschreibung: 'Fahrt', menge: '1', einzelpreis: '30' }),
        ausgefuellt({ beschreibung: 'Material', menge: '3', einheit: 'kg', einzelpreis: '4,50', steuersatz: '7' }),
      ],
    })
    fireEvent.click(entfernenKnopf(2))

    expect(positionen()).toHaveLength(2)
    expect(werte(1)).toEqual({ beschreibung: 'Beratung', menge: '2', einheit: 'Stück', einzelpreis: '100', steuersatz: '19 %' })
    expect(werte(2)).toEqual({ beschreibung: 'Material', menge: '3', einheit: 'kg', einzelpreis: '4,50', steuersatz: '7 %' })
    expect(summe(1)).toBe(euro('200,00'))
    expect(summe(2)).toBe(euro('13,50'))
    // Der Fokus bleibt im Formular: auf der Beschreibung der vorigen Position (setzt das Formular verzögert).
    await waitFor(() => expect(feld(1, 'Beschreibung')).toHaveFocus())

    fireEvent.click(entfernenKnopf(1))
    expect(positionen()).toHaveLength(1)
    expect(werte(1).beschreibung).toBe('Material')
    expect(entfernenKnopf(1)).toBeDisabled()
    await waitFor(() => expect(feld(1, 'Beschreibung')).toHaveFocus())
  })

  it('sperrt „Position hinzufügen“ bei 50 Positionen mit Hinweis (AC-4)', () => {
    zeigen(mitPositionen(49))
    expect(hinzufuegen()).toBeEnabled()
    expect(screen.queryByText('Höchstens 50 Positionen.')).not.toBeInTheDocument()

    fireEvent.click(hinzufuegen())
    expect(positionen()).toHaveLength(50)
    expect(werte(50)).toEqual(LEER)
    expect(hinzufuegen()).toBeDisabled()
    expect(screen.getByText('Höchstens 50 Positionen.')).toBeInTheDocument()
    expect(hinzufuegen()).toHaveAttribute('aria-describedby', screen.getByText('Höchstens 50 Positionen.').id)
  })

  it('zeigt die Summe je Position beim Tippen, kaufmännisch gerundet (AC-5, EC-6)', () => {
    zeigen()
    eintragen(1, 'Menge', '0,5')
    expect(summe(1)).toBe('–')
    eintragen(1, 'Einzelpreis netto (€)', '0,01')
    expect(summe(1)).toBe(euro('0,01'))

    eintragen(1, 'Menge', '1,5')
    eintragen(1, 'Einzelpreis netto (€)', '19,90')
    expect(summe(1)).toBe(euro('29,85'))

    eintragen(1, 'Einzelpreis netto (€)', '1.5')
    expect(summe(1)).toBe('–')

    eintragen(1, 'Einzelpreis netto (€)', '0')
    expect(summe(1)).toBe(euro('0,00'))
  })

  it('rechnet jede Position aus ihren eigenen Werten (AC-5)', () => {
    zeigen()
    fireEvent.click(hinzufuegen())
    eintragen(2, 'Menge', '3')
    eintragen(2, 'Einzelpreis netto (€)', '1.234,56')
    expect(summe(2)).toBe('–')
    eintragen(2, 'Einzelpreis netto (€)', '1234,56')
    expect(summe(1)).toBe('–')
    expect(summe(2)).toBe(euro('3.703,68'))
  })

  it('markiert nach dem Absenden leere Pflichtfelder der richtigen Position mit Meldung (AC-4)', async () => {
    const absenden = zeigen({ ...START, kunde_id: KUNDE })
    eintragen(1, 'Beschreibung', 'Beratung')
    eintragen(1, 'Menge', '1,5')
    eintragen(1, 'Einzelpreis netto (€)', '19,90')
    fireEvent.click(hinzufuegen())
    await absendenKlicken()

    expect(absenden).not.toHaveBeenCalled()
    const meldungen = {
      Beschreibung: 'Bitte eine Beschreibung eingeben.',
      Menge: 'Menge als Zahl größer 0 eingeben, höchstens drei Nachkommastellen, z. B. 1,5.',
      'Einzelpreis netto (€)': 'Betrag mit Komma eingeben, z. B. 19,90.',
    }
    for (const [label, meldung] of Object.entries(meldungen)) {
      const eingabe = feld(2, label)
      expect(eingabe).toHaveAttribute('aria-invalid', 'true')
      const fehler = within(position(2)).getByText(meldung)
      expect(eingabe).toHaveAttribute('aria-describedby', fehler.closest('[id]')?.id)
      expect(feld(1, label)).toHaveAttribute('aria-invalid', 'false')
      expect(feld(1, label)).not.toHaveAttribute('aria-describedby')
    }
    expect(feld(2, 'Beschreibung')).toHaveAttribute('aria-describedby', 'positionen-1-beschreibung-fehler')
    expect(feld(2, 'Einheit')).toHaveAttribute('aria-invalid', 'false')
    expect(feld(2, 'Steuersatz')).toHaveAttribute('aria-invalid', 'false')
    expect(within(position(1)).queryByRole('alert')).not.toBeInTheDocument()
  })

  it('markiert auch Einheit und Steuersatz, wenn sie ungültig sind', async () => {
    zeigen({ ...START, kunde_id: KUNDE, positionen: [ausgefuellt({ einheit: '', steuersatz: '16' })] })
    await absendenKlicken()

    expect(feld(1, 'Einheit')).toHaveAttribute('aria-invalid', 'true')
    expect(feld(1, 'Einheit')).toHaveAttribute('aria-describedby', 'positionen-0-einheit-fehler')
    expect(document.getElementById('positionen-0-einheit-fehler')?.textContent).toBe('Bitte eine Einheit eingeben.')
    expect(feld(1, 'Steuersatz')).toHaveAttribute('aria-invalid', 'true')
    expect(feld(1, 'Steuersatz')).toHaveAttribute('aria-describedby', 'positionen-0-steuersatz-fehler')
    expect(document.getElementById('positionen-0-steuersatz-fehler')?.textContent).toBe('Bitte 19 %, 7 % oder 0 % wählen.')
  })

  it('zeigt Fehler der ganzen Liste unter den Positionen', async () => {
    zeigen({ ...START, kunde_id: KUNDE, positionen: [] })
    await absendenKlicken()
    expect(document.getElementById('positionen-fehler')?.textContent).toBe('Mindestens eine Position.')
  })

  it('gibt gültige Positionen an das Formular weiter', async () => {
    const absenden = zeigen({ ...START, kunde_id: KUNDE })
    eintragen(1, 'Beschreibung', 'Beratung')
    eintragen(1, 'Menge', '1,5')
    eintragen(1, 'Einheit', 'Std.')
    eintragen(1, 'Einzelpreis netto (€)', '19,90')
    await steuersatzWaehlen(1, '7 %')
    expect(werte(1).steuersatz).toBe('7 %')
    await absendenKlicken()

    expect(absenden).toHaveBeenCalledTimes(1)
    expect(absenden.mock.calls[0][0].positionen).toEqual([
      { beschreibung: 'Beratung', menge: BigInt(1500), einheit: 'Std.', einzelpreis: BigInt(1990), steuersatz: 7 },
    ])
  })

  it('erreicht jedes Feld über seine Beschriftung, je Position eindeutig', () => {
    zeigen()
    fireEvent.click(hinzufuegen())
    const kennungen = [1, 2].map((nummer) =>
      ['Beschreibung', 'Menge', 'Einheit', 'Einzelpreis netto (€)', 'Steuersatz'].map((label) => feld(nummer, label).id),
    )
    expect(kennungen).toEqual([
      ['positionen-0-beschreibung', 'positionen-0-menge', 'positionen-0-einheit', 'positionen-0-einzelpreis', 'positionen-0-steuersatz'],
      ['positionen-1-beschreibung', 'positionen-1-menge', 'positionen-1-einheit', 'positionen-1-einzelpreis', 'positionen-1-steuersatz'],
    ])
    expect(feld(1, 'Menge')).toHaveAttribute('inputmode', 'decimal')
    expect(feld(1, 'Einzelpreis netto (€)')).toHaveAttribute('inputmode', 'decimal')
    expect(feld(1, 'Steuersatz')).toHaveRole('combobox')
    expect(screen.getAllByLabelText('Menge')).toHaveLength(2)
  })
})
