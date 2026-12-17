'use client'

import { Button } from '@/components/ui/button'

// Fehler im Seiteninhalt: Die Navigation bleibt bedienbar, weil das Layout nicht betroffen ist (EC-4).
export default function Fehler({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 py-16 text-center">
      <p className="text-sm text-muted-foreground">Die Seite konnte nicht geladen werden.</p>
      <Button onClick={() => reset()}>Erneut versuchen</Button>
    </div>
  )
}
