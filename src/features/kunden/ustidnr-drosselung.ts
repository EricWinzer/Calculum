import 'server-only'
import { FENSTER_MS, gedrosselt } from './ustidnr-drosselung.rules'

// Zähler nur im Arbeitsspeicher: genau eine Server-Instanz, Neustart leert sie (siehe design.md).
// Zählen und Prüfen geschehen in einem Schritt ohne Warten, daher kommen auch gleichzeitige
// Anfragen nicht an der Grenze vorbei.
const nachKonto = new Map<string, number[]>()

export function pruefungBeginnen(kontoId: string, zeitpunkt?: number): { frei: boolean } {
  const jetzt = zeitpunkt ?? Date.now()

  for (const [schluessel, zeiten] of nachKonto) {
    const aktuell = zeiten.filter((zeit) => jetzt - zeit < FENSTER_MS)
    if (aktuell.length === 0) nachKonto.delete(schluessel)
    else nachKonto.set(schluessel, aktuell)
  }

  const bisher = nachKonto.get(kontoId) ?? []
  if (gedrosselt(bisher, jetzt)) return { frei: false }
  nachKonto.set(kontoId, [...bisher, jetzt])
  return { frei: true }
}
