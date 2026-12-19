'use server'

import { revalidatePath } from 'next/cache'
import { unstable_rethrow } from 'next/navigation'
import { z } from 'zod'
import { angemeldetenNutzerHolen, DienstNichtErreichbar } from '@/lib/auth/zugang'
import { bruttoZuGross, firmendatenMeldung, MELDUNG, summenBerechnen } from './rechnung.rules'
import { rechnungSchema } from './rechnung.schema'
import { rechnungAusstellen } from './rechnungen.data'

// Feldfehler je Pfad, z. B. „positionen.0.menge“; das Formular markiert damit die Felder (AC-6).
export type Feldfehler = Record<string, string>

export type ErstellErgebnis =
  | { ok: true; id: string; rechnungsnummer: string }
  | { ok: false; code: 'eingabe_ungueltig'; meldung: string; feldfehler: Feldfehler }
  | { ok: false; code: 'firmendaten_unvollstaendig'; meldung: string; fehlend: string[] }
  | {
      ok: false
      code: 'summe_zu_gross' | 'kunde_nicht_gefunden' | 'nummernkreis_voll' | 'dienst_nicht_erreichbar'
      meldung: string
    }

const eingabeUngueltig = (feldfehler: Feldfehler): ErstellErgebnis => ({
  ok: false,
  code: 'eingabe_ungueltig',
  meldung: MELDUNG.eingabe_ungueltig,
  feldfehler,
})

// Rechnung erstellen = ausstellen (AC-7). Immer ein Ergebnisobjekt, nur die Weiterleitung zur Anmeldung geht weiter.
// Die Absendekennung vergibt das Formular beim Öffnen; dieselbe Kennung liefert die schon erstellte Rechnung (EC-2, EC-3).
export async function rechnungErstellen(eingabe: unknown, absendekennung: unknown): Promise<ErstellErgebnis> {
  try {
    await angemeldetenNutzerHolen()

    // Erneut prüfen: Vom Browser wird nichts Berechnetes übernommen (AC-7).
    const geprueft = rechnungSchema.safeParse(eingabe)
    if (!geprueft.success) {
      const feldfehler: Feldfehler = {}
      for (const { path, message } of geprueft.error.issues) feldfehler[path.join('.')] ??= message
      return eingabeUngueltig(feldfehler)
    }
    // Eine fehlende oder falsche Kennung kommt nur an der Oberfläche vorbei zustande.
    if (!z.uuid().safeParse(absendekennung).success) return eingabeUngueltig({})

    // Die Grenze der Bruttosumme vor dem Aufruf (EC-7); die gespeicherten Summen rechnet die Datenbank selbst.
    const summen = summenBerechnen(
      geprueft.data.positionen.map((p) => ({ menge: p.menge, preis: p.einzelpreis, steuersatz: p.steuersatz })),
    )
    if (bruttoZuGross(summen)) return { ok: false, code: 'summe_zu_gross', meldung: MELDUNG.summe_zu_gross }

    const ergebnis = await rechnungAusstellen(geprueft.data, absendekennung as string)
    if (ergebnis.art === 'abgelehnt') {
      switch (ergebnis.grund) {
        case 'eingabe_ungueltig':
          return eingabeUngueltig({})
        case 'firmendaten_unvollstaendig':
          return {
            ok: false,
            code: 'firmendaten_unvollstaendig',
            meldung: firmendatenMeldung(ergebnis.fehlend),
            fehlend: ergebnis.fehlend,
          }
        default:
          return { ok: false, code: ergebnis.grund, meldung: MELDUNG[ergebnis.grund] }
      }
    }

    // „bereits_vorhanden“ verhält sich für den Nutzer wie „erstellt“: Die Rechnung gibt es genau einmal.
    revalidatePath('/rechnungen')
    return { ok: true, id: ergebnis.id, rechnungsnummer: ergebnis.rechnungsnummer }
  } catch (ursache) {
    // Bei abgelaufener Sitzung führt die Weiterleitung zur Anmeldung.
    unstable_rethrow(ursache)
    // Jeder andere Fehler zählt wie „Dienst nicht erreichbar“: Die Eingaben von bis zu 50 Positionen bleiben stehen,
    // und das Wiederholen ist sicher, weil es dieselbe Absendekennung sendet (EC-3).
    const fehler = ursache as { name?: string; code?: string; protokolliert?: boolean } | null
    if (!(ursache instanceof DienstNichtErreichbar) && !fehler?.protokolliert) {
      console.error('[rechnungen] Erstellen fehlgeschlagen:', fehler?.code || fehler?.name)
    }
    return { ok: false, code: 'dienst_nicht_erreichbar', meldung: MELDUNG.dienst_nicht_erreichbar }
  }
}
