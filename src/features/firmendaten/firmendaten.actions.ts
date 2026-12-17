'use server'

import { revalidatePath } from 'next/cache'
import { angemeldetenNutzerHolen, DienstNichtErreichbar } from '@/lib/auth/zugang'
import { firmendatenSpeichern as speichern } from './firmendaten.data'
import { firmendatenSchema, type Firmendaten } from './firmendaten.schema'

export type SpeicherErgebnis =
  | { ok: true; daten: Firmendaten }
  | {
      ok: false
      code: 'eingabe_ungueltig' | 'dienst_nicht_erreichbar'
      meldung: string
      feldfehler?: Partial<Record<keyof Firmendaten, string>>
    }

export async function firmendatenSpeichern(eingabe: unknown): Promise<SpeicherErgebnis> {
  try {
    await angemeldetenNutzerHolen()

    const geprueft = firmendatenSchema.safeParse(eingabe)
    if (!geprueft.success) {
      const feldfehler: Partial<Record<keyof Firmendaten, string>> = {}
      for (const { path, message } of geprueft.error.issues) {
        feldfehler[path[0] as keyof Firmendaten] ??= message
      }
      return { ok: false, code: 'eingabe_ungueltig', meldung: 'Bitte die markierten Felder prüfen.', feldfehler }
    }

    await speichern(geprueft.data)
    revalidatePath('/firmendaten')
    return { ok: true, daten: geprueft.data }
  } catch (ursache) {
    // Alles andere, auch die Weiterleitung zur Anmeldung, geht weiter nach oben.
    if (!(ursache instanceof DienstNichtErreichbar)) throw ursache
    return {
      ok: false,
      code: 'dienst_nicht_erreichbar',
      meldung: 'Der Dienst ist gerade nicht erreichbar. Bitte gleich erneut versuchen.',
    }
  }
}
