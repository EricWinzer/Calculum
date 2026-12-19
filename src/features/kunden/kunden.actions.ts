'use server'

import { revalidatePath } from 'next/cache'
import { unstable_rethrow } from 'next/navigation'
import { angemeldetenNutzerHolen, DienstNichtErreichbar } from '@/lib/auth/zugang'
import {
  kundeAendern as aendern,
  kundeAnlegen as anlegen,
  kundeLaden,
  kundeLoeschen as loeschen,
  pruefungSpeichern,
} from './kunden.data'
import { pruefungNoetig, type Ergebnis, type Grund } from './kunden.rules'
import { kundeSchema, type Kunde } from './kunden.schema'
import { pruefungBeginnen } from './ustidnr-drosselung'
import { viesPruefen } from './vies.integration'

type Feldfehler = Partial<Record<keyof Kunde, string>>

// Was aus der Prüfung geworden ist. „geprueft“ hat einen Verlaufseintrag (AC-15, AC-18).
export type PruefAusgang =
  | { art: 'geprueft'; ergebnis: Ergebnis; grund: Grund | null }
  | { art: 'gedrosselt' }
  | { art: 'kunde_fehlt' }

// Nach dem Speichern kommt noch die Prüfung. Scheitert sie, ist der Kunde trotzdem gespeichert.
export type PruefNachSpeichern = PruefAusgang | { art: 'nicht_abgeschlossen' }

type Fehler =
  | { ok: false; code: 'eingabe_ungueltig'; meldung: string; feldfehler: Feldfehler }
  | { ok: false; code: 'kunde_nicht_gefunden'; meldung: string }
  | { ok: false; code: 'dienst_nicht_erreichbar'; meldung: string }

export type SpeicherErgebnis = { ok: true; kundeId: string; pruefung: PruefNachSpeichern | null } | Fehler
export type PruefErgebnis =
  | { ok: true; pruefung: PruefAusgang }
  | Fehler
  | { ok: false; code: 'keine_ust_idnr'; meldung: string }
export type LoeschErgebnis =
  | { ok: true }
  | Fehler
  | { ok: false; code: 'rechnungen_vorhanden'; meldung: string }

const MELDUNG_DIENST = 'Der Dienst ist gerade nicht erreichbar. Bitte gleich erneut versuchen.'
const MELDUNG_KUNDE = 'Dieser Kunde existiert nicht mehr.'

const dienstFehler = (): Fehler => ({ ok: false, code: 'dienst_nicht_erreichbar', meldung: MELDUNG_DIENST })
const kundeNichtGefunden = (): Fehler => ({ ok: false, code: 'kunde_nicht_gefunden', meldung: MELDUNG_KUNDE })

// Alles andere, auch die Weiterleitung zur Anmeldung, geht weiter nach oben.
async function mitDienstfehler<T>(aufgabe: () => Promise<T>): Promise<T | Fehler> {
  try {
    return await aufgabe()
  } catch (ursache) {
    if (!(ursache instanceof DienstNichtErreichbar)) throw ursache
    return dienstFehler()
  }
}

function feldfehler(eingabe: unknown) {
  const geprueft = kundeSchema.safeParse(eingabe)
  if (geprueft.success) return { daten: geprueft.data }
  const fehler: Feldfehler = {}
  for (const { path, message } of geprueft.error.issues) fehler[path[0] as keyof Kunde] ??= message
  return {
    fehler: {
      ok: false,
      code: 'eingabe_ungueltig',
      meldung: 'Bitte die markierten Felder prüfen.',
      feldfehler: fehler,
    } satisfies Fehler,
  }
}

// Prüfung eines Kunden: drosseln, bei VIES nachfragen, den Abruf im Verlauf festhalten.
// Ein Ausfall von VIES ist ein Ergebnis („nicht prüfbar“), kein Fehler (ADR-003, AC-18).
async function pruefungDurchfuehren(kontoId: string, kundeId: string, nummer: string): Promise<PruefAusgang> {
  if (!pruefungBeginnen(kontoId).frei) return { art: 'gedrosselt' }

  const antwort = await viesPruefen(nummer)
  const grund = antwort.ergebnis === 'nicht_pruefbar' ? antwort.grund : null
  const ergebnis = await pruefungSpeichern({ kundeId, nummer, ergebnis: antwort.ergebnis, grund })
  if (ergebnis === 'kunde_fehlt') return { art: 'kunde_fehlt' }
  // Doppelter Abruf in derselben Sekunde (EC-2): Es bleibt beim vorhandenen Eintrag.
  return { art: 'geprueft', ergebnis: antwort.ergebnis, grund }
}

// Die Prüfung nach dem Speichern. Ein Fehler hier ist ein Teilerfolg und kein Fehlschlag: Meldete die
// Aktion „nicht erreichbar“, würde ein zweites Absenden den Kunden doppelt anlegen (BUG-3).
// Nur die Weiterleitung zur Anmeldung geht weiter nach oben (EC-6).
async function pruefungNachSpeichern(kontoId: string, kundeId: string, nummer: string): Promise<PruefNachSpeichern> {
  try {
    return await pruefungDurchfuehren(kontoId, kundeId, nummer)
  } catch (ursache) {
    unstable_rethrow(ursache)
    // Nicht verschlucken: Ein Programmfehler in der Prüfung soll im Protokoll stehen (Supabase-Fehler tragen schon ihr eigenes).
    // Fehler der Datenschicht stehen schon mit Code und Status im Protokoll (BUG-15).
    const fehler = ursache as { name?: string; code?: string; protokolliert?: boolean } | null
    if (!(ursache instanceof DienstNichtErreichbar) && !fehler?.protokolliert) {
      console.error('[kunden] Prüfung nach dem Speichern fehlgeschlagen:', fehler?.code || fehler?.name)
    }
    return { art: 'nicht_abgeschlossen' }
  }
}

export async function kundeAnlegen(eingabe: unknown): Promise<SpeicherErgebnis> {
  return mitDienstfehler(async () => {
    const nutzer = await angemeldetenNutzerHolen()
    const { daten, fehler } = feldfehler(eingabe)
    if (!daten) return fehler

    const kundeId = await anlegen(daten)
    // Zuerst gespeichert, dann geprüft: Der Kunde bleibt auch bei einem Ausfall von VIES erhalten.
    const pruefung = daten.ust_idnr ? await pruefungNachSpeichern(nutzer.id, kundeId, daten.ust_idnr) : null
    revalidatePath('/kunden')
    return { ok: true as const, kundeId, pruefung }
  })
}

export async function kundeAendern(id: string, eingabe: unknown): Promise<SpeicherErgebnis> {
  return mitDienstfehler(async () => {
    const nutzer = await angemeldetenNutzerHolen()
    const alt = await kundeLaden(id)
    if (!alt) return kundeNichtGefunden()

    // Die Kundenart ist fest; eine abweichende Eingabe wird nicht angenommen.
    const { daten, fehler } = feldfehler(
      typeof eingabe === 'object' && eingabe !== null ? { ...eingabe, kundenart: alt.kundenart } : eingabe,
    )
    if (!daten) return fehler

    if (!(await aendern(id, daten))) return kundeNichtGefunden()
    const pruefung =
      daten.ust_idnr && pruefungNoetig(alt.ust_idnr, daten.ust_idnr)
        ? await pruefungNachSpeichern(nutzer.id, id, daten.ust_idnr)
        : null
    // Fehlt der Kunde inzwischen, bleibt das Formular stehen. Next rendert bei jeder Revalidierung die offene Seite
    // neu, und deren notFound() ersetzte die Meldung; deshalb dann gar nichts neu laden (BUG-16, BUG-17, EC-3).
    if (pruefung?.art === 'kunde_fehlt') return { ok: true as const, kundeId: id, pruefung }
    revalidatePath('/kunden')
    revalidatePath(`/kunden/${id}`)
    return { ok: true as const, kundeId: id, pruefung }
  })
}

export async function ustIdnrPruefen(id: string): Promise<PruefErgebnis> {
  return mitDienstfehler(async () => {
    const nutzer = await angemeldetenNutzerHolen()
    const kunde = await kundeLaden(id)
    if (!kunde) return kundeNichtGefunden()
    if (kunde.kundenart !== 'unternehmen' || !kunde.ust_idnr) {
      return { ok: false as const, code: 'keine_ust_idnr' as const, meldung: 'Für diesen Kunden ist keine USt-IdNr. eingetragen.' }
    }
    const pruefung = await pruefungDurchfuehren(nutzer.id, id, kunde.ust_idnr)
    // Fehlt der Kunde inzwischen, bleibt die Seite stehen: Ein Neu-Rendern zeigte „nicht gefunden“ statt der Meldung (BUG-14, EC-3).
    if (pruefung.art === 'kunde_fehlt') return { ok: true as const, pruefung }
    revalidatePath('/kunden')
    revalidatePath(`/kunden/${id}`)
    return { ok: true as const, pruefung }
  })
}

export async function kundeLoeschen(id: string): Promise<LoeschErgebnis> {
  return mitDienstfehler(async () => {
    await angemeldetenNutzerHolen()
    if (await loeschen(id) === 'rechnungen_vorhanden') {
      return {
        ok: false as const,
        code: 'rechnungen_vorhanden' as const,
        meldung: 'Dieser Kunde hat Rechnungen und kann nicht gelöscht werden.',
      }
    }
    revalidatePath('/kunden')
    return { ok: true as const }
  })
}
