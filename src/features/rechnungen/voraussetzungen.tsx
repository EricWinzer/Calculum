import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

// Karte „Das fehlt noch“ (AC-2): Ohne vollständige Firmendaten oder ohne Kunden gibt es kein Formular,
// nur diese Karte mit je einer Zeile und dem Weg dorthin.
export function Voraussetzungen({ fehlendeFirmendaten, hatKunden }: { fehlendeFirmendaten: string[]; hatKunden: boolean }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Das fehlt noch</h2>
        </CardTitle>
        <CardDescription>Erst dann lässt sich eine Rechnung schreiben.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-4">
          {fehlendeFirmendaten.length > 0 && (
            <li className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm">
                Die Firmendaten sind unvollständig. Es fehlen: {fehlendeFirmendaten.join(', ')}.
              </span>
              <Link href="/firmendaten" className={buttonVariants({ variant: 'outline' })}>
                Zu den Firmendaten
              </Link>
            </li>
          )}
          {!hatKunden && (
            <li className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm">Es ist noch kein Kunde angelegt.</span>
              <Link href="/kunden/neu" className={buttonVariants({ variant: 'outline' })}>
                Kunde anlegen
              </Link>
            </li>
          )}
        </ul>
      </CardContent>
    </Card>
  )
}
