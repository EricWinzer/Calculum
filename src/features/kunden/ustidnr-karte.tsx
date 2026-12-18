'use client'

import { useState, useTransition } from 'react'
import { unstable_rethrow, useRouter } from 'next/navigation'
import { RefreshCwIcon } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ustIdnrPruefen } from './kunden.actions'
import { aktuellerStatus, GRUND_TEXT, zeitpunktAnzeige, type Pruefung } from './kunden.rules'
import { UstIdnrStatus } from './ustidnr-status'

const GEDROSSELT = 'Zu viele Prüfungen, bitte in einer Minute erneut versuchen.'
const DIENSTFEHLER = 'Der Dienst ist gerade nicht erreichbar. Bitte gleich erneut versuchen.'

// Zeigt Nummer, Status und Zeitpunkt der letzten Prüfung zur heutigen Nummer (AC-15) und
// bietet „Erneut prüfen“ an, aber nur mit Nummer (AC-16, EC-8).
export function UstIdnrKarte({
  kundeId,
  nummer,
  pruefungen,
}: {
  kundeId: string
  nummer: string | null
  pruefungen: Pruefung[]
}) {
  const router = useRouter()
  const [meldung, setMeldung] = useState<string | null>(null)
  const [laeuft, starten] = useTransition()
  const { status, pruefung } = aktuellerStatus(nummer, pruefungen)

  const erneutPruefen = () => {
    setMeldung(null)
    starten(async () => {
      try {
        const ergebnis = await ustIdnrPruefen(kundeId)
        // Nur eine Prüfung mit Verlaufseintrag ändert die Seite. Bei einer Meldung bleibt sie stehen:
        // Ein Neuladen würde bei einem gelöschten Kunden „Seite nicht gefunden“ zeigen und die Meldung wegnehmen (EC-3).
        if (!ergebnis.ok) return setMeldung(ergebnis.meldung)
        if (ergebnis.pruefung.art === 'gedrosselt') return setMeldung(GEDROSSELT)
        if (ergebnis.pruefung.art === 'kunde_fehlt') return setMeldung('Dieser Kunde existiert nicht mehr.')
        // Der Verlauf kommt vom Server: Seite neu laden, damit das neue Ergebnis erscheint.
        router.refresh()
      } catch (ursache) {
        // Bei abgelaufener Sitzung führt die Weiterleitung zur Anmeldung (EC-6).
        unstable_rethrow(ursache)
        setMeldung(DIENSTFEHLER)
      }
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>USt-IdNr.</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {nummer ? (
          <p className="font-mono text-base">{nummer}</p>
        ) : (
          <p className="text-sm text-muted-foreground">Keine USt-IdNr. eingetragen.</p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <UstIdnrStatus status={status} />
          {pruefung && (
            <span className="text-sm text-muted-foreground">Abgerufen am {zeitpunktAnzeige(pruefung.abgerufen_am)}</span>
          )}
        </div>
        {pruefung?.grund && <p className="text-sm text-muted-foreground">{GRUND_TEXT[pruefung.grund]}</p>}
        {meldung && (
          <Alert variant="destructive" role="alert">
            <AlertDescription>{meldung}</AlertDescription>
          </Alert>
        )}
        {nummer && (
          <Button type="button" variant="outline" onClick={erneutPruefen} disabled={laeuft} className="self-start">
            <RefreshCwIcon aria-hidden />
            {laeuft ? 'Prüfe …' : 'Erneut prüfen'}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
