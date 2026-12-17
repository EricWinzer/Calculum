import 'server-only'
import { gesperrtBis, type Versuch } from './anmeldesperre.rules'

// Zähler nur im Arbeitsspeicher: genau eine Server-Instanz, Neustart leert sie (siehe design.md).
const GRENZE_EMAIL = 5
const GRENZE_IP = 20
const AUFBEWAHRUNG_MS = 30 * 60_000
const GRENZE_WARTEND = 20

const nachEmail = new Map<string, Versuch[]>()
const nachIp = new Map<string, Versuch[]>()

// Je Adresse läuft immer nur ein Versuch, die weiteren warten.
const reihen = new Map<string, { ende: Promise<void>; anzahl: number }>()

export type Kennung = { id: string; email: string; ip: string; freigeben: () => void }

// Liefert die Freigabe, sobald der Versuch an der Reihe ist; null, wenn zu viele warten.
async function anstellen(adresse: string): Promise<(() => void) | null> {
  const reihe = reihen.get(adresse) ?? { ende: Promise.resolve(), anzahl: 0 }
  if (reihe.anzahl >= GRENZE_WARTEND) return null

  const vorher = reihe.ende
  let fertig!: () => void
  reihe.ende = new Promise<void>((erledigt) => {
    fertig = erledigt
  })
  reihe.anzahl++
  reihen.set(adresse, reihe)
  await vorher

  return () => {
    reihe.anzahl--
    if (reihe.anzahl === 0) reihen.delete(adresse)
    fertig()
  }
}

function aufraeumen(zaehler: Map<string, Versuch[]>, jetzt: number) {
  for (const [schluessel, versuche] of zaehler) {
    const aktuell = versuche.filter((v) => jetzt - v.zeitpunkt < AUFBEWAHRUNG_MS)
    if (aktuell.length === 0) zaehler.delete(schluessel)
    else zaehler.set(schluessel, aktuell)
  }
}

// Stellt den Versuch an, prüft dann die Sperre und zählt ihn als offen. So kommen gleichzeitige
// Anfragen weder an der Grenze je Adresse noch an der je IP vorbei.
// Jeder freie Versuch muss mit versuchAbschliessen beendet werden.
export async function versuchBeginnen(
  email: string,
  ip: string,
  zeitpunkt?: number,
): Promise<{ frei: true; kennung: Kennung } | { frei: false; gesperrtBis: number | null }> {
  const adresse = email.trim().toLowerCase()
  const freigeben = await anstellen(adresse)
  if (!freigeben) return { frei: false, gesperrtBis: null }

  const jetzt = zeitpunkt ?? Date.now()
  aufraeumen(nachEmail, jetzt)
  aufraeumen(nachIp, jetzt)

  // 15 Minuten gesperrt wird eine Quelle nur nach abgeschlossenen Fehlversuchen: Laufende Anfragen
  // (etwa mit ungültigem CAPTCHA) dürfen sie nicht für andere sperren (BUG-2).
  const vonIp = nachIp.get(ip) ?? []
  const enden = [
    gesperrtBis(nachEmail.get(adresse) ?? [], GRENZE_EMAIL, jetzt),
    gesperrtBis(vonIp.filter((v) => v.zustand === 'fehlgeschlagen'), GRENZE_IP, jetzt),
  ].filter((ende) => ende !== null)
  if (enden.length > 0) {
    freigeben()
    return { frei: false, gesperrtBis: Math.max(...enden) }
  }
  // Laufende Versuche belegen die Grenze mit, sonst kämen gleichzeitige Anfragen an ihr vorbei
  // (BUG-6). Abgelehnt wird dann nur kurz, ohne Sperrzeit (design.md → Ausnahme SEC-04).
  if (gesperrtBis(vonIp, GRENZE_IP, jetzt) !== null) {
    freigeben()
    return { frei: false, gesperrtBis: null }
  }

  const id = crypto.randomUUID()
  const versuch: Versuch = { id, zeitpunkt: jetzt, zustand: 'offen' }
  nachEmail.set(adresse, [...(nachEmail.get(adresse) ?? []), versuch])
  nachIp.set(ip, [...(nachIp.get(ip) ?? []), { ...versuch }])
  return { frei: true, kennung: { id, email: adresse, ip, freigeben } }
}

export function versuchAbschliessen(
  { id, email, ip, freigeben }: Kennung,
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
  freigeben()
}
