import { Fragment } from 'react'
import { FeldFehler } from '@/components/formular/feld-fehler'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { bruttoZuGross, euroAnzeige, MELDUNG, steuersatzAnzeige, summenAusEingabe } from './rechnung.rules'

export const SUMMEN_FEHLER_ID = 'summen-fehler'

// Karte „Summen“ (AC-5): rechnet bei jeder Änderung neu, nur zur Ansicht. Gespeichert werden die Summen,
// die die Datenbank selbst berechnet. Über der Grenze steht die Meldung hier (EC-7).
export function SummenVorschau({
  positionen,
}: {
  positionen: { menge: string; einzelpreis: string; steuersatz: string }[]
}) {
  const summen = summenAusEingabe(positionen)
  const zuGross = bruttoZuGross(summen)

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Summen</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-2 text-sm">
          <dt>Nettosumme</dt>
          <dd className="text-right tabular-nums">{euroAnzeige(summen.netto)}</dd>
          {summen.steuern.map((steuer) => (
            <Fragment key={steuer.steuersatz}>
              <dt className="text-muted-foreground">
                Umsatzsteuer {steuersatzAnzeige(steuer.steuersatz)} auf {euroAnzeige(steuer.netto)}
              </dt>
              <dd className="text-right tabular-nums">{euroAnzeige(steuer.steuer)}</dd>
            </Fragment>
          ))}
          <dt className="border-t pt-2 font-semibold">Bruttosumme</dt>
          <dd
            className={`border-t pt-2 text-right font-semibold tabular-nums ${zuGross ? 'text-destructive' : ''}`}
            data-testid="bruttosumme"
          >
            {euroAnzeige(summen.brutto)}
          </dd>
        </dl>
        {zuGross && <FeldFehler id={SUMMEN_FEHLER_ID} meldung={MELDUNG.summe_zu_gross} />}
      </CardContent>
    </Card>
  )
}
