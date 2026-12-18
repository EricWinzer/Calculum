// Reine Regeln für Rechnungen: Zahlen lesen, Summen und Umsatzsteuer rechnen, Grenzen,
// Datenbank- und Anzeigeformate, Kalendertage und Meldungstexte.

export type Steuersatz = 19 | 7 | 0
export const STEUERSAETZE: readonly Steuersatz[] = [19, 7, 0]

// Gerechnet wird nur mit ganzen Zahlen als bigint: Mengen in Tausendsteln, Preise und Beträge in Cent.
// Gleitkomma rundet 0,005 nicht sicher auf 0,01, und Höchstmenge × Höchstpreis passt nicht in eine
// normale JavaScript-Zahl. BigInt-Literale (1n) gehen mit target ES2017 nicht, daher BigInt(...).
const NULLWERT = BigInt(0)
const FUENFZIG = BigInt(50)
const HUNDERT = BigInt(100)
const FUENFHUNDERT = BigInt(500)
const TAUSEND = BigInt(1000)

export const MENGE_MAX = BigInt(99_999_999) // 99.999,999
export const PREIS_MAX = BigInt(99_999_999) // 999.999,99 €
export const BRUTTO_MAX = BigInt(9_999_999_999) // 99.999.999,99 €
export const POSITIONEN_MAX = 50
export const ZAHLUNGSZIEL_MAX = 90

const DATUM_MIN = '2000-01-01'
const DATUM_MAX = '2099-12-31'

// Nur Komma als Dezimaltrenner, ohne Tausenderpunkt: „1.234“ ließe sich als 1,234 oder 1234 lesen,
// und ein stilles Fehllesen bei Geld ist schlimmer als eine Meldung.
const MENGE_MUSTER = /^(\d+)(?:,(\d{1,3}))?$/
const PREIS_MUSTER = /^(\d+)(?:,(\d{1,2}))?$/

function dezimalLesen(text: string, muster: RegExp, stellen: number): bigint | null {
  const treffer = muster.exec(text.trim())
  if (!treffer) return null
  return BigInt(treffer[1] + (treffer[2] ?? '').padEnd(stellen, '0'))
}

// „1,5“ → 1500 Tausendstel. Der erlaubte Bereich wird hier nicht geprüft, auch 0 ist lesbar.
export function mengeLesen(text: string): bigint | null {
  return dezimalLesen(text, MENGE_MUSTER, 3)
}

// „19,90“ → 1990 Cent.
export function preisLesen(text: string): bigint | null {
  return dezimalLesen(text, PREIS_MUSTER, 2)
}

// Tausendstel × Cent ergibt Tausendstel-Cent; kaufmännisch auf den Cent gerundet (0,005 wird 0,01).
// Alle Werte sind ≥ 0, die BigInt-Division schneidet ab.
export function zeilensumme(menge: bigint, preis: bigint): bigint {
  return (menge * preis + FUENFHUNDERT) / TAUSEND
}

export function steuerAusNetto(netto: bigint, satz: Steuersatz): bigint {
  return (netto * BigInt(satz) + FUENFZIG) / HUNDERT
}

export type PositionWerte = { menge: bigint; preis: bigint; steuersatz: Steuersatz }
export type Summen = {
  netto: bigint
  steuern: { steuersatz: Steuersatz; netto: bigint; steuer: bigint }[]
  umsatzsteuer: bigint
  brutto: bigint
}

// Die Umsatzsteuer wird je Satz aus der Summe der Zeilensummen gerechnet, nicht je Position:
// So entstehen keine Rundungsfehler, die sich über viele kleine Positionen aufaddieren.
export function summenBerechnen(positionen: PositionWerte[]): Summen {
  const steuern = STEUERSAETZE.filter((satz) => positionen.some((p) => p.steuersatz === satz)).map((satz) => {
    const netto = positionen
      .filter((p) => p.steuersatz === satz)
      .reduce((summe, p) => summe + zeilensumme(p.menge, p.preis), NULLWERT)
    return { steuersatz: satz, netto, steuer: steuerAusNetto(netto, satz) }
  })
  const netto = steuern.reduce((summe, s) => summe + s.netto, NULLWERT)
  const umsatzsteuer = steuern.reduce((summe, s) => summe + s.steuer, NULLWERT)
  return { netto, steuern, umsatzsteuer, brutto: netto + umsatzsteuer }
}

// Vorschau beim Tippen (AC-5): Die Werte kommen als Text aus dem Formular. Unlesbare Mengen und Preise
// zählen als 0; der Satz kommt aus der Auswahl (19, 7, 0), sonst gilt die Vorbelegung 19 %.
export function summenAusEingabe(positionen: { menge: string; einzelpreis: string; steuersatz: string }[]): Summen {
  return summenBerechnen(
    positionen.map((p) => ({
      menge: mengeLesen(p.menge) ?? NULLWERT,
      preis: preisLesen(p.einzelpreis) ?? NULLWERT,
      steuersatz: STEUERSAETZE.find((satz) => String(satz) === p.steuersatz) ?? 19,
    })),
  )
}

export function bruttoZuGross(summen: Summen): boolean {
  return summen.brutto > BRUTTO_MAX
}

// Ganze Zahl als Text mit Punkt und fester Zahl an Nachkommastellen, z. B. 5 Cent → „0.05“.
function mitPunkt(wert: bigint, stellen: number): string {
  const text = wert.toString().padStart(stellen + 1, '0')
  return `${text.slice(0, -stellen)}.${text.slice(-stellen)}`
}

// Mengen und Preise gehen als Text an die Datenbank, nie als Gleitkommazahl.
export function mengeFuerDb(menge: bigint): string {
  return mitPunkt(menge, 3)
}

export function preisFuerDb(preis: bigint): string {
  return mitPunkt(preis, 2)
}

// Die Datenbank liefert Dezimalzahlen als Text mit Punkt; Nachkommastellen können fehlen oder mit
// Nullen aufgefüllt sein. Weitere Stellen ungleich 0 würden still abgeschnitten, daher ein Fehler.
function ausDb(text: string, stellen: number): bigint {
  const treffer = /^(\d+)(?:\.(\d+))?$/.exec(text.trim())
  const nachkomma = (treffer?.[2] ?? '').padEnd(stellen, '0')
  if (!treffer || /[^0]/.test(nachkomma.slice(stellen))) {
    throw new Error(`Unerwarteter Zahlenwert aus der Datenbank: ${text}`)
  }
  return BigInt(treffer[1] + nachkomma.slice(0, stellen))
}

export function centAusDb(text: string): bigint {
  return ausDb(text, 2)
}

export function tausendstelAusDb(text: string): bigint {
  return ausDb(text, 3)
}

function tausenderpunkte(ganz: string): string {
  return ganz.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

// „1.234,56 €“ mit geschütztem Leerzeichen, damit der Betrag nie vom €-Zeichen getrennt umbricht.
export function euroAnzeige(cent: bigint): string {
  const text = cent.toString().padStart(3, '0')
  return `${tausenderpunkte(text.slice(0, -2))},${text.slice(-2)} €`
}

// „1,5“ statt „1,500“: Nachkommastellen nur, soweit sie etwas aussagen.
export function mengeAnzeige(tausendstel: bigint): string {
  const text = tausendstel.toString().padStart(4, '0')
  const ganz = tausenderpunkte(text.slice(0, -3))
  const nachkomma = text.slice(-3).replace(/0+$/, '')
  return nachkomma ? `${ganz},${nachkomma}` : ganz
}

export function steuersatzAnzeige(satz: Steuersatz): string {
  return `${satz} %`
}

// Reiner Kalendertag ohne Uhrzeit: nur umstellen, keine Zeitzonen-Umrechnung.
export function datumAnzeige(iso: string): string {
  const [jahr, monat, tag] = iso.split('-')
  return `${tag}.${monat}.${jahr}`
}

function alsUtc(iso: string): Date {
  const [jahr, monat, tag] = iso.split('-').map(Number)
  return new Date(Date.UTC(jahr, monat - 1, tag))
}

// Genau YYYY-MM-DD, ein echter Kalendertag (kein 30. Februar) und im erlaubten Zeitraum.
export function datumGueltig(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso < DATUM_MIN || iso > DATUM_MAX) return false
  return alsUtc(iso).toISOString().slice(0, 10) === iso
}

// In UTC gerechnet, damit die Zeitumstellung keinen Tag verschiebt.
export function faelligAm(iso: string, tage: number): string {
  const datum = alsUtc(iso)
  datum.setUTCDate(datum.getUTCDate() + tage)
  return datum.toISOString().slice(0, 10)
}

const BERLINER_TAG = new Intl.DateTimeFormat('de-DE', {
  timeZone: 'Europe/Berlin',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

// „Heute“ ist der Tag in deutscher Zeit, unabhängig von der Zeitzone des Rechners.
export function heuteInBerlin(jetzt: Date): string {
  const teile = Object.fromEntries(BERLINER_TAG.formatToParts(jetzt).map((t) => [t.type, t.value]))
  return `${teile.year}-${teile.month}-${teile.day}`
}

export type FehlerCode =
  | 'eingabe_ungueltig'
  | 'summe_zu_gross'
  | 'firmendaten_unvollstaendig'
  | 'kunde_nicht_gefunden'
  | 'nummernkreis_voll'
  | 'dienst_nicht_erreichbar'

export const MELDUNG: Record<FehlerCode, string> = {
  eingabe_ungueltig: 'Bitte die markierten Felder prüfen.',
  summe_zu_gross: `Die Bruttosumme darf ${euroAnzeige(BRUTTO_MAX)} nicht übersteigen.`,
  firmendaten_unvollstaendig: 'Die Firmendaten sind unvollständig.',
  kunde_nicht_gefunden: 'Dieser Kunde existiert nicht mehr. Bitte einen anderen Kunden wählen.',
  nummernkreis_voll: 'Für dieses Rechnungsjahr sind alle 9999 Rechnungsnummern vergeben.',
  dienst_nicht_erreichbar: 'Die Rechnung konnte nicht gespeichert werden. Bitte erneut versuchen.',
}

// Nennt die fehlenden Pflichtangaben; ohne Liste bleibt es bei der allgemeinen Meldung.
export function firmendatenMeldung(fehlend: string[]): string {
  if (fehlend.length === 0) return MELDUNG.firmendaten_unvollstaendig
  return `${MELDUNG.firmendaten_unvollstaendig} Es fehlen: ${fehlend.join(', ')}.`
}

// Geladene Rechnungen: Beträge und Mengen kommen als Text mit Punkt aus der Datenbank.
export type RechnungInListe = {
  id: string
  rechnungsnummer: string
  empfaenger_name: string
  rechnungsdatum: string
  bruttosumme: string
}

export type Rechnungsposition = {
  positionsnummer: number
  beschreibung: string
  menge: string
  einheit: string
  einzelpreis: string
  steuersatz: Steuersatz
  summe_netto: string
}

export type Rechnungssteuer = { steuersatz: Steuersatz; nettobetrag: string; steuerbetrag: string }

export type Rechnung = {
  id: string
  rechnungsnummer: string
  rechnungsdatum: string
  leistungsdatum: string
  zahlungsziel: number
  faellig_am: string
  aussteller_firmenname: string
  aussteller_strasse: string
  aussteller_plz: string
  aussteller_ort: string
  aussteller_land: string
  aussteller_steuernummer: string | null
  aussteller_ust_idnr: string | null
  aussteller_iban: string
  aussteller_bic: string | null
  aussteller_bankname: string | null
  aussteller_telefon: string | null
  aussteller_kontakt_email: string | null
  aussteller_fusszeile: string | null
  empfaenger_name: string
  empfaenger_strasse: string
  empfaenger_plz: string
  empfaenger_ort: string
  empfaenger_land: string
  empfaenger_ust_idnr: string | null
  nettosumme: string
  umsatzsteuer: string
  bruttosumme: string
  positionen: Rechnungsposition[] // nach positionsnummer
  steuern: Rechnungssteuer[] // Satz absteigend
}
