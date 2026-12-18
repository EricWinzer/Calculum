import 'server-only'
import { z } from 'zod'
import { angemeldetenNutzerHolen, DienstNichtErreichbar } from '@/lib/auth/zugang'
import { createClient } from '@/lib/supabase/server'
import type { Ergebnis, Grund, Kundenart, Pruefung } from './kunden.rules'
import type { Kunde } from './kunden.schema'

const SPALTEN = 'id, kundenart, name, strasse, plz, ort, land, ust_idnr, email'
const PRUEFUNG_SPALTEN = 'ust_idnr, ergebnis, grund, abgerufen_am'

export type KundeStand = {
  id: string
  kundenart: Kundenart
  name: string
  strasse: string
  plz: string
  ort: string
  land: string
  ust_idnr: string | null
  email: string | null
}

export type KundeInListe = Pick<KundeStand, 'id' | 'kundenart' | 'name' | 'ort' | 'ust_idnr'> & {
  pruefungen: Pruefung[]
}

// Alle Funktionen arbeiten mit der Sitzung des Nutzers; Row Level Security gilt zusätzlich.
// Unerwartete Fehler werden einmal mit Code und Status protokolliert, nie mit Kundendaten.
function ablehnen(aktion: string, status: number, code?: string): never {
  console.error(`[kunden] ${aktion} fehlgeschlagen:`, code, status)
  if (status === 0 || status >= 500) throw new DienstNichtErreichbar()
  // „protokolliert“: Der Aufrufer oben in der Kette protokolliert diesen Fehler nicht noch einmal (BUG-15).
  throw Object.assign(new Error(`Kunden ${aktion} fehlgeschlagen`), { protokolliert: true })
}

// Eine Kennung, die keine ist, kann zu keinem Kunden gehören (AC-26).
export const istKundenId = (id: string) => z.uuid().safeParse(id).success

export async function kundenListe(): Promise<KundeInListe[]> {
  await angemeldetenNutzerHolen()
  const supabase = await createClient()
  const { data, error, status } = await supabase
    .from('kunden')
    .select(`id, kundenart, name, ort, ust_idnr, ustidnr_pruefungen (${PRUEFUNG_SPALTEN})`)
  if (error) ablehnen('Laden', status, error.code)
  return (data ?? []).map(({ ustidnr_pruefungen, ...kunde }) => ({
    ...(kunde as Omit<KundeInListe, 'pruefungen'>),
    pruefungen: (ustidnr_pruefungen ?? []) as Pruefung[],
  }))
}

export async function kundeLaden(id: string): Promise<KundeStand | null> {
  await angemeldetenNutzerHolen()
  if (!istKundenId(id)) return null
  const supabase = await createClient()
  const { data, error, status } = await supabase.from('kunden').select(SPALTEN).eq('id', id).maybeSingle()
  if (error) ablehnen('Laden', status, error.code)
  return (data as KundeStand | null) ?? null
}

export async function pruefungenLaden(kundeId: string): Promise<Pruefung[]> {
  await angemeldetenNutzerHolen()
  const supabase = await createClient()
  const { data, error, status } = await supabase
    .from('ustidnr_pruefungen')
    .select(PRUEFUNG_SPALTEN)
    .eq('kunde_id', kundeId)
    .order('abgerufen_am', { ascending: false })
  if (error) ablehnen('Laden der Prüfungen', status, error.code)
  return (data ?? []) as Pruefung[]
}

// Namen anderer eigener Kunden mit derselben USt-IdNr. (AC-12).
export async function andereKundenMitNummer(kundeId: string, nummer: string): Promise<string[]> {
  await angemeldetenNutzerHolen()
  const supabase = await createClient()
  const { data, error, status } = await supabase
    .from('kunden')
    .select('name')
    .eq('ust_idnr', nummer)
    .neq('id', kundeId)
  if (error) ablehnen('Suche nach doppelter Nummer', status, error.code)
  return (data ?? []).map((zeile) => zeile.name as string)
}

// Das Konto setzt die Datenbank aus der Sitzung, nicht der Aufrufer.
export async function kundeAnlegen(daten: Kunde): Promise<string> {
  await angemeldetenNutzerHolen()
  const supabase = await createClient()
  const { data, error, status } = await supabase.from('kunden').insert(daten).select('id').single()
  if (error) ablehnen('Anlegen', status, error.code)
  return data.id as string
}

// Die Kundenart ist nicht änderbar und gehört nicht zu den geschriebenen Feldern.
export async function kundeAendern(id: string, daten: Kunde): Promise<boolean> {
  await angemeldetenNutzerHolen()
  const supabase = await createClient()
  const { kundenart: _kundenart, ...aenderbar } = daten
  const { data, error, status } = await supabase
    .from('kunden')
    .update(aenderbar)
    .eq('id', id)
    .select('id')
    .maybeSingle()
  if (error) ablehnen('Ändern', status, error.code)
  return data !== null
}

// 23503: Eine Rechnung verweist auf den Kunden (legt PROJ-4 an), das Löschen ist gesperrt (AC-14).
export async function kundeLoeschen(id: string): Promise<'geloescht' | 'rechnungen_vorhanden'> {
  await angemeldetenNutzerHolen()
  // Eine Kennung, die keine ist, gibt es nicht; es ist nichts zu löschen.
  if (!istKundenId(id)) return 'geloescht'
  const supabase = await createClient()
  const { error, status } = await supabase.from('kunden').delete().eq('id', id)
  if (error?.code === '23503') return 'rechnungen_vorhanden'
  if (error) ablehnen('Löschen', status, error.code)
  return 'geloescht'
}

// 23505: In dieser Sekunde gibt es schon eine Prüfung dieses Kunden (EC-2).
// 23503: Den Kunden gibt es nicht mehr (EC-3).
export async function pruefungSpeichern(eintrag: {
  kundeId: string
  nummer: string
  ergebnis: Ergebnis
  grund: Grund | null
}): Promise<'gespeichert' | 'doppelt' | 'kunde_fehlt'> {
  await angemeldetenNutzerHolen()
  const supabase = await createClient()
  const { error, status } = await supabase.from('ustidnr_pruefungen').insert({
    kunde_id: eintrag.kundeId,
    ust_idnr: eintrag.nummer,
    ergebnis: eintrag.ergebnis,
    grund: eintrag.grund,
  })
  if (error?.code === '23505') return 'doppelt'
  if (error?.code === '23503') return 'kunde_fehlt'
  if (error) ablehnen('Speichern der Prüfung', status, error.code)
  return 'gespeichert'
}
