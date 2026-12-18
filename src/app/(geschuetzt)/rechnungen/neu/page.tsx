import type { Metadata } from 'next'
import { Seitenkopf } from '@/components/rahmen/seitenkopf'
import { firmendatenLaden } from '@/features/firmendaten/firmendaten.data'
import { fehlendePflichtangaben } from '@/features/firmendaten/firmendaten.rules'
import { FirmendatenHinweis } from '@/features/rahmen/firmendaten-hinweis'
import { heuteInBerlin } from '@/features/rechnungen/rechnung.rules'
import { RechnungFormular } from '@/features/rechnungen/rechnung-formular'
import { kundenFuerAuswahl } from '@/features/rechnungen/rechnungen.data'
import { Voraussetzungen } from '@/features/rechnungen/voraussetzungen'

export const metadata: Metadata = { title: 'Rechnung schreiben' }

export default async function RechnungSchreibenSeite() {
  // Beide Datenfunktionen prüfen die Anmeldung: ohne Sitzung führen sie zur Anmeldeseite.
  const [firmendaten, kunden] = await Promise.all([firmendatenLaden(), kundenFuerAuswahl()])
  const fehlend = fehlendePflichtangaben(firmendaten)
  // „Heute“ ist der Tag in Berlin, bestimmt beim Aufruf der Seite (Entscheidung 16).
  const heute = heuteInBerlin(new Date())
  const bereit = fehlend.length === 0 && kunden.length > 0

  return (
    <div className="flex flex-col gap-8">
      <FirmendatenHinweis />
      <Seitenkopf titel="Rechnung schreiben" beschreibung="Kunden wählen, Positionen eingeben und die Rechnung ausstellen." />
      {/* Fehlt etwas, gibt es kein Formular, nur die Karte „Das fehlt noch“ (AC-2). */}
      {bereit ? (
        <RechnungFormular kunden={kunden} heute={heute} />
      ) : (
        <Voraussetzungen fehlendeFirmendaten={fehlend} hatKunden={kunden.length > 0} />
      )}
    </div>
  )
}
