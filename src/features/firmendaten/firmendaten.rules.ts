import { formatiereIban } from '@/lib/formate/iban.rules'
import type { Firmendaten, FirmendatenEingabe } from './firmendaten.schema'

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

// Gespeicherter Stand als Formularwerte: leere Angaben als leerer Text, IBAN in Vierergruppen,
// ohne gespeichertes Land wird Deutschland vorgeschlagen.
export function fuersFormular(daten: Stand): FirmendatenEingabe {
  return {
    firmenname: daten.firmenname ?? '',
    strasse: daten.strasse ?? '',
    plz: daten.plz ?? '',
    ort: daten.ort ?? '',
    land: daten.land ?? 'DE',
    steuernummer: daten.steuernummer ?? '',
    ust_idnr: daten.ust_idnr ?? '',
    iban: formatiereIban(daten.iban ?? ''),
    bic: daten.bic ?? '',
    bankname: daten.bankname ?? '',
    telefon: daten.telefon ?? '',
    kontakt_email: daten.kontakt_email ?? '',
    fusszeile: daten.fusszeile ?? '',
  }
}
