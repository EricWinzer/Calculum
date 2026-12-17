import type { Metadata } from 'next'
import { TriangleAlertIcon } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { firmendatenLaden } from '@/features/firmendaten/firmendaten.data'
import { fehlendePflichtangaben, fuersFormular } from '@/features/firmendaten/firmendaten.rules'
import { FirmendatenFormular } from '@/features/firmendaten/firmendaten-formular'

export const metadata: Metadata = { title: 'Firmendaten' }

export default async function FirmendatenSeite() {
  const stand = await firmendatenLaden()
  const fehlend = fehlendePflichtangaben(stand)

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Firmendaten</h1>
        <p className="text-sm text-muted-foreground">
          Diese Angaben stehen als Rechnungssteller auf jeder Rechnung.
        </p>
      </div>
      {fehlend.length > 0 && (
        <Alert>
          <TriangleAlertIcon aria-hidden className="text-warning" />
          <AlertDescription className="text-foreground">
            Es fehlen noch: {fehlend.join(', ')}
          </AlertDescription>
        </Alert>
      )}
      <FirmendatenFormular anfang={fuersFormular(stand)} />
    </div>
  )
}
