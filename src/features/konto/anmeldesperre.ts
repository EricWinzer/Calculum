import 'server-only'
import { gesperrtBis, type Versuch } from './anmeldesperre.rules'

// Zähler nur im Arbeitsspeicher: genau eine Server-Instanz, Neustart leert sie (siehe design.md).
const GRENZE_EMAIL = 5
const GRENZE_IP = 20
const AUFBEWAHRUNG_MS = 30 * 60_000

const nachEmail = new Map<string, Versuch[]>()
const nachIp = new Map<string, Versuch[]>()

export type Kennung = { id: string; email: string; ip: string }

function aufraeumen(zaehler: Map<string, Versuch[]>, jetzt: number) {
  for (const [schluessel, versuche] of zaehler) {
    const aktuell = versuche.filter((v) => jetzt - v.zeitpunkt < AUFBEWAHRUNG_MS)
    if (aktuell.length === 0) zaehler.delete(schluessel)
    else zaehler.set(schluessel, aktuell)
  }
}

// Prüft die Sperre und zählt den Versuch sofort als offen. Beides geschieht ohne `await`,
// deshalb kommen auch gleichzeitige Anfragen nicht an der Grenze vorbei.
export function versuchBeginnen(
  email: string,
  ip: string,
  jetzt = Date.now(),
): { frei: true; kennung: Kennung } | { frei: false; gesperrtBis: number } {
  aufraeumen(nachEmail, jetzt)
  aufraeumen(nachIp, jetzt)
  const adresse = email.trim().toLowerCase()

  const enden = [
    gesperrtBis(nachEmail.get(adresse) ?? [], GRENZE_EMAIL, jetzt),
    gesperrtBis(nachIp.get(ip) ?? [], GRENZE_IP, jetzt),
  ].filter((ende) => ende !== null)
  if (enden.length > 0) return { frei: false, gesperrtBis: Math.max(...enden) }

  const id = crypto.randomUUID()
  const versuch: Versuch = { id, zeitpunkt: jetzt, zustand: 'offen' }
  nachEmail.set(adresse, [...(nachEmail.get(adresse) ?? []), versuch])
  nachIp.set(ip, [...(nachIp.get(ip) ?? []), { ...versuch }])
  return { frei: true, kennung: { id, email: adresse, ip } }
}

export function versuchAbschliessen(
  { id, email, ip }: Kennung,
  ergebnis: 'erfolgreich' | 'fehlgeschlagen' | 'neutral',
): void {
  const abschliessen = (zaehler: Map<string, Versuch[]>, schluessel: string) => {
    const versuche = zaehler.get(schluessel) ?? []
    if (ergebnis === 'fehlgeschlagen') {
      for (const v of versuche) if (v.id === id) v.zustand = 'fehlgeschlagen'
      return
    }
    zaehler.set(schluessel, versuche.filter((v) => v.id !== id))
  }
  abschliessen(nachIp, ip)
  abschliessen(nachEmail, email)
  // Ein Erfolg löscht zusätzlich die Fehlversuche dieser Adresse.
  if (ergebnis === 'erfolgreich') {
    nachEmail.set(email, (nachEmail.get(email) ?? []).filter((v) => v.zustand === 'offen'))
  }
}
