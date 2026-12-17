'use client'

import { Button } from '@/components/ui/button'

// Fehler im Seiteninhalt: Die Navigation bleibt bedienbar, weil das Layout nicht betroffen ist (EC-4).
// „retry“ lädt die Server-Daten neu; „reset“ allein würde denselben Fehler sofort wieder zeigen.
export default function Fehler({ reset, retry }: { reset: () => void; retry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 py-16 text-center">
      <p className="text-sm text-muted-foreground">Die Seite konnte nicht geladen werden.</p>
      <Button onClick={() => (retry ?? reset)()}>Erneut versuchen</Button>
    </div>
  )
}
