'use client'

import { Button } from '@/components/ui/button'

export default function Fehler({ reset, retry }: { reset: () => void; retry?: () => void }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-semibold">Etwas ist schiefgelaufen.</h1>
      <p className="text-sm text-muted-foreground">
        Die Seite konnte nicht geladen werden. Bitte gleich erneut versuchen.
      </p>
      <Button size="lg" onClick={() => (retry ?? reset)()}>
        Erneut versuchen
      </Button>
    </main>
  )
}
