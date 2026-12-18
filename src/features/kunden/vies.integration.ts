import 'server-only'
import { PRAEFIXE } from '@/lib/formate/ust-idnr.rules'
import type { Grund } from './kunden.rules'

// Öffentliche VIES-Schnittstelle der EU-Kommission, ohne Schlüssel (ADR-003).
const BASIS = 'https://ec.europa.eu/taxation_customs/vies/rest-api/ms'
const ZEITLIMIT_MS = 10_000

export type ViesErgebnis =
  | { ergebnis: 'gueltig' | 'ungueltig' }
  | { ergebnis: 'nicht_pruefbar'; grund: Grund }

const nichtPruefbar = (grund: Grund): ViesErgebnis => ({ ergebnis: 'nicht_pruefbar', grund })

// Fehlerwörter von VIES (userError) auf die Gründe der Spec abbilden.
function ausFehlerwort(fehlerwort: unknown): ViesErgebnis {
  switch (fehlerwort) {
    case 'INVALID':
    case 'INVALID_INPUT':
      return { ergebnis: 'ungueltig' }
    case 'TIMEOUT':
      return nichtPruefbar('zeitueberschreitung')
    case 'SERVICE_UNAVAILABLE':
    case 'IP_BLOCKED':
    case 'VAT_BLOCKED':
      return nichtPruefbar('dienst_nicht_erreichbar')
    case 'MS_UNAVAILABLE':
      return nichtPruefbar('land_nicht_verfuegbar')
    case 'GLOBAL_MAX_CONCURRENT_REQ':
    case 'GLOBAL_MAX_CONCURRENT_REQ_TIME':
    case 'MS_MAX_CONCURRENT_REQ':
    case 'MS_MAX_CONCURRENT_REQ_TIME':
      return nichtPruefbar('dienst_ausgelastet')
    default:
      return nichtPruefbar('antwort_unerwartet')
  }
}

// Erwartet eine normalisierte, formal gültige Nummer (Präfix des EU-Staats, Griechenland „EL“).
// Gibt immer ein Ergebnis zurück, nie eine Ausnahme: Ein Ausfall von VIES darf nichts blockieren.
// `abruf` ist die Nahtstelle für Tests.
export async function viesPruefen(nummer: string, abruf: typeof fetch = fetch): Promise<ViesErgebnis> {
  const praefix = nummer.slice(0, 2)
  const rest = nummer.slice(2)
  if (!PRAEFIXE.has(praefix)) return nichtPruefbar('land_nicht_abgedeckt')
  // Nur Buchstaben und Ziffern gehören in die Adresse des Aufrufs (SEC-02).
  if (!/^[A-Z0-9]{2,12}$/.test(rest)) return { ergebnis: 'ungueltig' }

  let antwort: Response
  try {
    antwort = await abruf(`${BASIS}/${praefix}/vat/${encodeURIComponent(rest)}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(ZEITLIMIT_MS),
    })
  } catch (fehler) {
    const name = (fehler as { name?: string } | null)?.name ?? ''
    return nichtPruefbar(name === 'TimeoutError' || name === 'AbortError' ? 'zeitueberschreitung' : 'dienst_nicht_erreichbar')
  }

  if (antwort.status === 429) return nichtPruefbar('dienst_ausgelastet')
  if (antwort.status >= 500) return nichtPruefbar('dienst_nicht_erreichbar')

  let inhalt: { isValid?: unknown; userError?: unknown }
  try {
    inhalt = await antwort.json()
  } catch (fehler) {
    // Auch das Lesen des Inhalts steht unter dem Zeitlimit: Stockt er, ist es eine Zeitüberschreitung.
    const name = (fehler as { name?: string } | null)?.name ?? ''
    return nichtPruefbar(name === 'TimeoutError' || name === 'AbortError' ? 'zeitueberschreitung' : 'antwort_unerwartet')
  }
  if (!antwort.ok) return ausFehlerwort(inhalt?.userError)
  if (inhalt?.isValid === true) return { ergebnis: 'gueltig' }
  if (inhalt?.isValid !== false) return nichtPruefbar('antwort_unerwartet')
  return ausFehlerwort(inhalt.userError)
}
