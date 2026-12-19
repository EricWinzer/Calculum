import { z } from 'zod'
import { zeichenAnzahl } from '@/lib/formate/text.rules'
import {
  MENGE_MAX,
  POSITIONEN_MAX,
  PREIS_MAX,
  STEUERSAETZE,
  ZAHLUNGSZIEL_MAX,
  datumGueltig,
  euroAnzeige,
  mengeAnzeige,
  mengeLesen,
  preisLesen,
  type Steuersatz,
} from './rechnung.rules'

const BESCHREIBUNG_MAX = 200
const EINHEIT_MAX = 20
const NULLWERT = BigInt(0)

const MELDUNG_DATUM = 'Bitte ein Datum zwischen 01.01.2000 und 31.12.2099 eingeben.'
const MELDUNG_ZAHLUNGSZIEL = `Zahlungsziel in ganzen Tagen von 0 bis ${ZAHLUNGSZIEL_MAX} eingeben.`
const MELDUNG_MENGE = 'Menge als Zahl größer 0 eingeben, höchstens drei Nachkommastellen, z. B. 1,5.'
const MELDUNG_PREIS = 'Betrag mit Komma eingeben, z. B. 19,90.'

const text = z.string().transform((wert) => wert.trim())

// Erst vereinheitlichen (schlägt bei Text nie fehl), dann alle Felder gemeinsam prüfen:
// so werden alle fehlerhaften Felder auf einmal markiert (AC-6).
const positionFelder = z.object({
  beschreibung: text,
  menge: text,
  einheit: text,
  einzelpreis: text,
  steuersatz: text,
})

const felder = z.object({
  kunde_id: text,
  rechnungsdatum: text,
  leistungsdatum: text,
  zahlungsziel: text,
  positionen: z.array(positionFelder),
})

type Werte = z.output<typeof felder>
type PositionWerte = z.output<typeof positionFelder>
type Feldfehler = { pfad: (string | number)[]; meldung: string }

// Nur Ziffern, damit „1,5“, „-1“ oder „1e1“ nicht still zu einer Zahl werden.
function zahlungszielLesen(wert: string): number | null {
  if (!/^\d+$/.test(wert)) return null
  const tage = Number(wert)
  return tage <= ZAHLUNGSZIEL_MAX ? tage : null
}

function steuersatzLesen(wert: string): Steuersatz | null {
  return STEUERSAETZE.find((satz) => String(satz) === wert) ?? null
}

// Je Feld nur die erste zutreffende Meldung (daher die else-Zweige).
function positionPruefen(p: PositionWerte, index: number, fehler: Feldfehler[]) {
  const melden = (feld: keyof PositionWerte, meldung: string) =>
    fehler.push({ pfad: ['positionen', index, feld], meldung })

  if (!p.beschreibung) melden('beschreibung', 'Bitte eine Beschreibung eingeben.')
  else if (zeichenAnzahl(p.beschreibung) > BESCHREIBUNG_MAX) melden('beschreibung', `Höchstens ${BESCHREIBUNG_MAX} Zeichen.`)

  const menge = mengeLesen(p.menge)
  if (menge === null || menge === NULLWERT) melden('menge', MELDUNG_MENGE)
  else if (menge > MENGE_MAX) melden('menge', `Höchstens ${mengeAnzeige(MENGE_MAX)}.`)

  if (!p.einheit) melden('einheit', 'Bitte eine Einheit eingeben.')
  else if (zeichenAnzahl(p.einheit) > EINHEIT_MAX) melden('einheit', `Höchstens ${EINHEIT_MAX} Zeichen.`)

  // 0 € ist erlaubt (z. B. eine kostenlose Leistung auf der Rechnung).
  const preis = preisLesen(p.einzelpreis)
  if (preis === null) melden('einzelpreis', MELDUNG_PREIS)
  else if (preis > PREIS_MAX) melden('einzelpreis', `Höchstens ${euroAnzeige(PREIS_MAX)}.`)

  if (steuersatzLesen(p.steuersatz) === null) melden('steuersatz', 'Bitte 19 %, 7 % oder 0 % wählen.')
}

// Liefert die Fehler in der Reihenfolge des Formulars, damit der Fokus auf das erste fehlerhafte Feld passt.
// Die Bruttosumme prüft die Action (summenBerechnen, bruttoZuGross), nicht das Schema.
function pruefen(w: Werte): Feldfehler[] {
  const fehler: Feldfehler[] = []
  const melden = (feld: keyof Werte, meldung: string) => fehler.push({ pfad: [feld], meldung })
  const datumPruefen = (feld: 'rechnungsdatum' | 'leistungsdatum', pflichtmeldung: string) => {
    if (!w[feld]) melden(feld, pflichtmeldung)
    else if (!datumGueltig(w[feld])) melden(feld, MELDUNG_DATUM)
  }

  if (!z.uuid().safeParse(w.kunde_id).success) melden('kunde_id', 'Bitte einen Kunden wählen.')
  datumPruefen('rechnungsdatum', 'Bitte ein Rechnungsdatum eingeben.')
  // Das Leistungsdatum darf vor oder nach dem Rechnungsdatum liegen.
  datumPruefen('leistungsdatum', 'Bitte ein Leistungsdatum eingeben.')
  if (zahlungszielLesen(w.zahlungsziel) === null) melden('zahlungsziel', MELDUNG_ZAHLUNGSZIEL)

  if (w.positionen.length === 0) melden('positionen', 'Mindestens eine Position.')
  else if (w.positionen.length > POSITIONEN_MAX) melden('positionen', `Höchstens ${POSITIONEN_MAX} Positionen.`)
  w.positionen.forEach((p, index) => positionPruefen(p, index, fehler))
  return fehler
}

// Zod ruft die Umwandlung nur auf, wenn die Prüfung nichts gemeldet hat; ein nicht lesbarer Wert
// wäre dort ein Programmfehler und soll laut scheitern statt still als 0 durchzugehen.
function gelesen<T>(wert: T | null): T {
  if (wert === null) throw new Error('Eingabe nach der Prüfung nicht lesbar.')
  return wert
}

export const rechnungSchema = felder
  .superRefine((werte, ctx) => {
    for (const { pfad, meldung } of pruefen(werte)) {
      ctx.addIssue({ code: 'custom', path: pfad, message: meldung })
    }
  })
  // Mengen in Tausendsteln und Preise in Cent als bigint (siehe rechnung.rules.ts).
  .transform((w) => ({
    ...w,
    zahlungsziel: gelesen(zahlungszielLesen(w.zahlungsziel)),
    positionen: w.positionen.map((p) => ({
      ...p,
      menge: gelesen(mengeLesen(p.menge)),
      einzelpreis: gelesen(preisLesen(p.einzelpreis)),
      steuersatz: gelesen(steuersatzLesen(p.steuersatz)),
    })),
  }))

export type RechnungEingabe = z.input<typeof rechnungSchema>
export type PositionEingabe = RechnungEingabe['positionen'][number]
export type Rechnungsdaten = z.output<typeof rechnungSchema>

// Vorbelegung einer neuen Position: Einheit „Stück“ und 19 %, alles andere leer.
export const LEERE_POSITION: PositionEingabe = {
  beschreibung: '',
  menge: '',
  einheit: 'Stück',
  einzelpreis: '',
  steuersatz: '19',
}

// Startwerte des Formulars: Rechnungs- und Leistungsdatum heute, Zahlungsziel 14 Tage, eine leere Position.
export function rechnungStart(heute: string): RechnungEingabe {
  return {
    kunde_id: '',
    rechnungsdatum: heute,
    leistungsdatum: heute,
    zahlungsziel: '14',
    positionen: [{ ...LEERE_POSITION }],
  }
}
