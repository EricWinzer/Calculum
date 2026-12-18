// Reine Regeln der Kundenverwaltung: Status der USt-IdNr., Suche, Sortierung und Anzeigetexte.
import type { KundeEingabe } from './kunden.schema'

export type Kundenart = 'unternehmen' | 'privatperson'
export type Ergebnis = 'gueltig' | 'ungueltig' | 'nicht_pruefbar'
export type Grund =
  | 'zeitueberschreitung'
  | 'dienst_nicht_erreichbar'
  | 'dienst_ausgelastet'
  | 'land_nicht_verfuegbar'
  | 'land_nicht_abgedeckt'
  | 'antwort_unerwartet'
export type Status = Ergebnis | 'noch_nicht_geprueft' | 'keine'

export type Pruefung = {
  ust_idnr: string
  ergebnis: Ergebnis
  grund: Grund | null
  abgerufen_am: string
}

export const KUNDENART_TEXT: Record<Kundenart, string> = {
  unternehmen: 'Unternehmen',
  privatperson: 'Privatperson',
}

export const STATUS_TEXT: Record<Status, string> = {
  gueltig: 'Gültig',
  ungueltig: 'Ungültig',
  nicht_pruefbar: 'Nicht prüfbar',
  noch_nicht_geprueft: 'Noch nicht geprüft',
  keine: 'Keine',
}

export const GRUND_TEXT: Record<Grund, string> = {
  zeitueberschreitung: 'VIES hat nicht geantwortet, bitte später erneut prüfen.',
  dienst_nicht_erreichbar: 'VIES ist gerade nicht erreichbar, bitte später erneut prüfen.',
  dienst_ausgelastet: 'VIES ist gerade ausgelastet, bitte später erneut prüfen.',
  land_nicht_verfuegbar: 'Der Dienst dieses Landes antwortet gerade nicht, bitte später erneut prüfen.',
  land_nicht_abgedeckt: 'Dieses Land wird von VIES nicht abgedeckt.',
  antwort_unerwartet: 'VIES hat unerwartet geantwortet, bitte später erneut prüfen.',
}

// Der Status wird nicht gespeichert, sondern aus dem Verlauf berechnet: Es zählt die neueste
// Prüfung zur heutigen Nummer. Ändert sich die Nummer, gilt das alte Ergebnis damit nicht mehr.
export function aktuellerStatus(
  nummer: string | null,
  pruefungen: Pruefung[],
): { status: Status; pruefung: Pruefung | null } {
  if (!nummer) return { status: 'keine', pruefung: null }
  const neueste = pruefungen
    .filter((p) => p.ust_idnr === nummer)
    .sort((a, b) => Date.parse(b.abgerufen_am) - Date.parse(a.abgerufen_am))[0]
  if (!neueste) return { status: 'noch_nicht_geprueft', pruefung: null }
  return { status: neueste.ergebnis, pruefung: neueste }
}

// Geprüft wird nur, wenn eine Nummer eingetragen ist und sie sich geändert hat.
export function pruefungNoetig(alteNummer: string | null, neueNummer: string | null): boolean {
  return !!neueNummer && neueNummer !== alteNummer
}

export function neuesteZuerst<T extends { abgerufen_am: string }>(pruefungen: T[]): T[] {
  return [...pruefungen].sort((a, b) => Date.parse(b.abgerufen_am) - Date.parse(a.abgerufen_am))
}

// Nach Name von A bis Z, mit deutscher Sortierregel (Umlaute, Groß- und Kleinschreibung).
export function sortiereKunden<T extends { name: string }>(kunden: T[]): T[] {
  return [...kunden].sort((a, b) => a.name.localeCompare(b.name, 'de', { sensitivity: 'base' }))
}

// Suchtext in Name oder Ort, Groß- und Kleinschreibung egal. Leerer Text zeigt alle.
export function filtereKunden<T extends { name: string; ort: string }>(kunden: T[], suche: string): T[] {
  const gesucht = suche.trim().toLocaleLowerCase('de')
  if (!gesucht) return kunden
  return kunden.filter(
    (k) => k.name.toLocaleLowerCase('de').includes(gesucht) || k.ort.toLocaleLowerCase('de').includes(gesucht),
  )
}

const ZEITPUNKT = new Intl.DateTimeFormat('de-DE', {
  timeZone: 'Europe/Berlin',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

// Beispiel: „18.12.2026, 14:32 Uhr“, immer in deutscher Zeit.
export function zeitpunktAnzeige(iso: string): string {
  return `${ZEITPUNKT.format(new Date(iso))} Uhr`
}

// Startwerte für „Kunde anlegen“: ein Unternehmen in Deutschland.
export const LEERER_KUNDE: KundeEingabe = {
  kundenart: 'unternehmen',
  name: '',
  strasse: '',
  plz: '',
  ort: '',
  land: 'DE',
  ust_idnr: '',
  email: '',
}

// Gespeicherter Kunde als Formularwerte: fehlende Angaben als leerer Text.
export function fuersFormular(kunde: {
  kundenart: Kundenart
  name: string
  strasse: string
  plz: string
  ort: string
  land: string
  ust_idnr: string | null
  email: string | null
}): KundeEingabe {
  return {
    kundenart: kunde.kundenart,
    name: kunde.name,
    strasse: kunde.strasse,
    plz: kunde.plz,
    ort: kunde.ort,
    land: kunde.land,
    ust_idnr: kunde.ust_idnr ?? '',
    email: kunde.email ?? '',
  }
}
