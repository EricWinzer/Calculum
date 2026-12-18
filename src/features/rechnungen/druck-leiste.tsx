'use client'

import Link from 'next/link'
import { ArrowLeftIcon, PrinterIcon } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'

// Leiste der Druckansicht, nur am Bildschirm (AC-10). „Drucken“ öffnet den Druckdialog des Browsers; dort lässt sich
// die Rechnung auch als PDF speichern. Der Dialog öffnet nicht von selbst (Entscheidung 22).
export function DruckLeiste({ rechnungId }: { rechnungId: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 print:hidden" data-testid="druck-leiste">
      <Link href={`/rechnungen/${rechnungId}`} className={buttonVariants({ variant: 'outline', size: 'lg' })}>
        <ArrowLeftIcon aria-hidden />
        Zurück zur Rechnung
      </Link>
      <Button type="button" size="lg" onClick={() => window.print()}>
        <PrinterIcon aria-hidden />
        Drucken
      </Button>
    </div>
  )
}
