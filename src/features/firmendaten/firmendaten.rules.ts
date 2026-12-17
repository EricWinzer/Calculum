import type { Firmendaten } from './firmendaten.schema'

type Stand = Partial<Record<keyof Firmendaten, string | null>>

// Leere Liste heißt vollständig. Wird auch PROJ-2 (Hinweisleiste) und PROJ-4 (Ausstellen) nutzen.
export function fehlendePflichtangaben(daten: Stand): string[] {
  const pflicht: [string, boolean][] = [
    ['Firmenname', !daten.firmenname],
    ['Straße', !daten.strasse],
    ['PLZ', !daten.plz],
    ['Ort', !daten.ort],
    ['Land', !daten.land],
    ['Steuernummer oder USt-IdNr.', !daten.steuernummer && !daten.ust_idnr],
    ['IBAN', !daten.iban],
  ]
  return pflicht.filter(([, fehlt]) => fehlt).map(([name]) => name)
}
