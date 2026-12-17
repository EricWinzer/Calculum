import { Suspense } from 'react'
import Link from 'next/link'
import { unstable_rethrow } from 'next/navigation'
import { TriangleAlertIcon } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { firmendatenLaden } from '@/features/firmendaten/firmendaten.data'
import { fehlendePflichtangaben } from '@/features/firmendaten/firmendaten.rules'

// Jede Seite im Bereich bindet die Hinweisleiste selbst ein (außer „Firmendaten“): So wird sie bei
// jedem Seitenwechsel neu erzeugt und ist nach dem Speichern sofort weg (EC-3).
// Eigener Ladebereich ohne Platzhalter: Die Seite wartet nicht auf Supabase.
export function FirmendatenHinweis() {
  return (
    <Suspense fallback={null}>
      <FirmendatenHinweisInhalt />
    </Suspense>
  )
}

export async function FirmendatenHinweisInhalt() {
  let fehlend: string[]
  try {
    fehlend = fehlendePflichtangaben(await firmendatenLaden())
  } catch (fehler) {
    // Weiterleitung zur Anmeldung durchreichen; jeder andere Fehler: keine Leiste (EC-2).
    unstable_rethrow(fehler)
    return null
  }
  if (fehlend.length === 0) return null

  return (
    <Alert>
      <TriangleAlertIcon aria-hidden className="text-warning" />
      <AlertDescription className="text-foreground">
        Firmendaten vervollständigen, um Rechnungen auszustellen.{' '}
        <Link href="/firmendaten" className="font-medium underline underline-offset-4">
          Zu den Firmendaten
        </Link>
      </AlertDescription>
    </Alert>
  )
}
