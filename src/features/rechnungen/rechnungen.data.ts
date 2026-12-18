import 'server-only'
import { z } from 'zod'
import { sortiereKunden } from '@/features/kunden/kunden.rules'
import { angemeldetenNutzerHolen, DienstNichtErreichbar } from '@/lib/auth/zugang'
import { createClient } from '@/lib/supabase/server'
import {
  mengeFuerDb,
  preisFuerDb,
  type FehlerCode,
  type Rechnung,
  type RechnungInListe,
  type Rechnungsposition,
  type Rechnungssteuer,
} from './rechnung.rules'
import type { Rechnungsdaten } from './rechnung.schema'

// Beträge und Mengen als Text (::text): Die Datenbank rechnet mit exakten Dezimalzahlen, als JSON-Zahl
// gingen sie durch Gleitkomma. Die Regeln lesen den Text ganzzahlig (centAusDb, tausendstelAusDb).
const LISTE_SPALTEN = 'id, rechnungsnummer, empfaenger_name, rechnungsdatum, bruttosumme::text'
const RECHNUNG_SPALTEN = [
  'id, rechnungsnummer, rechnungsdatum, leistungsdatum, zahlungsziel, faellig_am',
  'aussteller_firmenname, aussteller_strasse, aussteller_plz, aussteller_ort, aussteller_land',
  'aussteller_steuernummer, aussteller_ust_idnr, aussteller_iban, aussteller_bic, aussteller_bankname',
  'aussteller_telefon, aussteller_kontakt_email, aussteller_fusszeile',
  'empfaenger_name, empfaenger_strasse, empfaenger_plz, empfaenger_ort, empfaenger_land, empfaenger_ust_idnr',
  'nettosumme::text, umsatzsteuer::text, bruttosumme::text',
  'positionen:rechnungspositionen(positionsnummer, beschreibung, menge::text, einheit, einzelpreis::text, steuersatz, summe_netto::text)',
  'steuern:rechnungssteuern(steuersatz, nettobetrag::text, steuerbetrag::text)',
].join(', ')

// Die Liste zeigt höchstens 500 Rechnungen und sagt, wenn es mehr gibt (Entscheidung 19). Supabase schnitte
// sonst ab 1000 Zeilen ohne Meldung ab.
export const LISTE_GRENZE = 500

export type KundeFuerAuswahl = { id: string; name: string; ort: string }

// Antwort der Datenbankfunktion rechnung_ausstellen, übersetzt.
export type AusstellErgebnis =
  | { art: 'erstellt' | 'bereits_vorhanden'; id: string; rechnungsnummer: string }
  | { art: 'abgelehnt'; grund: Exclude<FehlerCode, 'dienst_nicht_erreichbar'>; fehlend: string[] }

const ABLEHNGRUENDE = [
  'eingabe_ungueltig',
  'summe_zu_gross',
  'firmendaten_unvollstaendig',
  'kunde_nicht_gefunden',
  'nummernkreis_voll',
] as const

const antwortSchema = z.union([
  z.object({
    ergebnis: z.enum(['erstellt', 'bereits_vorhanden']),
    id: z.uuid(),
    rechnungsnummer: z.string().regex(/^\d{8}$/),
  }),
  z.object({
    ergebnis: z.literal('abgelehnt'),
    grund: z.enum(ABLEHNGRUENDE),
    fehlend: z.array(z.string()).optional(),
  }),
])

// Unerwartete Fehler werden einmal mit Code und Status protokolliert, nie mit Namen, Anschriften oder Beträgen.
function ablehnen(aktion: string, status: number, code?: string): never {
  console.error(`[rechnungen] ${aktion} fehlgeschlagen:`, code, status)
  if (status === 0 || status >= 500) throw new DienstNichtErreichbar()
  // „protokolliert“: Der Aufrufer protokolliert diesen Fehler nicht noch einmal.
  throw Object.assign(new Error(`Rechnungen ${aktion} fehlgeschlagen`), { protokolliert: true })
}

// Eine Kennung, die keine ist, kann zu keiner Rechnung gehören (AC-12).
export const istRechnungsId = (id: string) => z.uuid().safeParse(id).success

// Alle Funktionen arbeiten mit der Sitzung des Nutzers; Row Level Security gilt zusätzlich (AC-12).
export async function rechnungenListe(): Promise<{ rechnungen: RechnungInListe[]; gekuerzt: boolean }> {
  await angemeldetenNutzerHolen()
  const supabase = await createClient()
  const { data, error, status } = await supabase
    .from('rechnungen')
    .select(LISTE_SPALTEN)
    .order('erstellt_am', { ascending: false })
    .limit(LISTE_GRENZE + 1)
  if (error) ablehnen('Laden', status, error.code)
  const zeilen = (data ?? []) as unknown as RechnungInListe[]
  return { rechnungen: zeilen.slice(0, LISTE_GRENZE), gekuerzt: zeilen.length > LISTE_GRENZE }
}

// Eine eigene Rechnung mit Positionen (nach Nummer) und Steuerzeilen (Satz absteigend), sonst null.
export async function rechnungLaden(id: string): Promise<Rechnung | null> {
  await angemeldetenNutzerHolen()
  if (!istRechnungsId(id)) return null
  const supabase = await createClient()
  const { data, error, status } = await supabase.from('rechnungen').select(RECHNUNG_SPALTEN).eq('id', id).maybeSingle()
  if (error) ablehnen('Laden', status, error.code)
  if (!data) return null
  const rechnung = data as unknown as Rechnung
  return {
    ...rechnung,
    positionen: [...(rechnung.positionen ?? [])].sort(
      (a: Rechnungsposition, b: Rechnungsposition) => a.positionsnummer - b.positionsnummer,
    ),
    steuern: [...(rechnung.steuern ?? [])].sort((a: Rechnungssteuer, b: Rechnungssteuer) => b.steuersatz - a.steuersatz),
  }
}

// Nur, was die Auswahl braucht: Kennung, Name und Ort, nach Name sortiert (deutsche Sortierregel).
export async function kundenFuerAuswahl(): Promise<KundeFuerAuswahl[]> {
  await angemeldetenNutzerHolen()
  const supabase = await createClient()
  const { data, error, status } = await supabase.from('kunden').select('id, name, ort')
  if (error) ablehnen('Laden der Kunden', status, error.code)
  return sortiereKunden((data ?? []) as KundeFuerAuswahl[])
}

// Ruft die Datenbankfunktion auf. Das Konto bestimmt die Datenbank aus der Sitzung, nie aus diesem Aufruf.
// Mengen und Preise gehen als Text mit Punkt, nie als Gleitkommazahl (Entscheidung 4).
export async function rechnungAusstellen(daten: Rechnungsdaten, absendekennung: string): Promise<AusstellErgebnis> {
  await angemeldetenNutzerHolen()
  const supabase = await createClient()
  const { data, error, status } = await supabase.rpc('rechnung_ausstellen', {
    p_kunde_id: daten.kunde_id,
    p_rechnungsdatum: daten.rechnungsdatum,
    p_leistungsdatum: daten.leistungsdatum,
    p_zahlungsziel: daten.zahlungsziel,
    p_positionen: daten.positionen.map((p) => ({
      beschreibung: p.beschreibung,
      menge: mengeFuerDb(p.menge),
      einheit: p.einheit,
      einzelpreis: preisFuerDb(p.einzelpreis),
      steuersatz: p.steuersatz,
    })),
    p_absendekennung: absendekennung,
  })
  if (error) ablehnen('Ausstellen', status, error.code)

  const antwort = antwortSchema.safeParse(data)
  if (!antwort.success) {
    // Auch „nicht_angemeldet“ landet hier: Die Action prüft die Anmeldung vorher, das ist also unerwartet.
    console.error('[rechnungen] Ausstellen: unerwartete Antwort der Datenbank')
    throw Object.assign(new Error('Unerwartete Antwort beim Ausstellen'), { protokolliert: true })
  }
  const a = antwort.data
  if (a.ergebnis === 'abgelehnt') return { art: 'abgelehnt', grund: a.grund, fehlend: a.fehlend ?? [] }
  return { art: a.ergebnis, id: a.id, rechnungsnummer: a.rechnungsnummer }
}
