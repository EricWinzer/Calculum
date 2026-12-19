'use client'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

// Rückfrage vor dem Ausstellen (Entscheidung 17): Danach ist die Rechnung fest. Das Formular öffnet den
// Dialog erst, wenn alle Angaben gültig sind, und sendet erst nach „Rechnung erstellen“ hier ab.
export function RechnungErstellenDialog({
  offen,
  beiOffenAenderung,
  kunde,
  brutto,
  laeuft,
  beiBestaetigung,
}: {
  offen: boolean
  beiOffenAenderung: (offen: boolean) => void
  kunde: string
  brutto: string
  laeuft: boolean
  beiBestaetigung: () => void
}) {
  // Solange die Anfrage läuft, bleibt der Dialog offen (auch Escape schließt ihn nicht).
  const aendereOffen = (neu: boolean) => {
    if (!laeuft) beiOffenAenderung(neu)
  }

  // Lange Kundennamen ohne Leerzeichen brechen um, statt den Dialog zu sprengen (wie beim Löschen eines Kunden).
  return (
    <AlertDialog open={offen} onOpenChange={aendereOffen}>
      <AlertDialogContent className="grid-cols-[minmax(0,1fr)]">
        <AlertDialogHeader className="grid-cols-[minmax(0,1fr)]">
          <AlertDialogTitle>Rechnung erstellen?</AlertDialogTitle>
          <AlertDialogDescription className="[overflow-wrap:anywhere] [word-break:break-word]">
            <span className="block">
              Kunde: <span className="font-medium text-foreground">{kunde}</span>
            </span>
            <span className="block">
              Bruttosumme: <span className="font-medium text-foreground tabular-nums">{brutto}</span>
            </span>
            <span className="mt-2 block">Danach lässt sich die Rechnung nicht mehr ändern oder löschen.</span>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={laeuft}>Zurück zum Formular</AlertDialogCancel>
          <AlertDialogAction type="button" onClick={beiBestaetigung} disabled={laeuft}>
            {laeuft ? 'Erstelle …' : 'Rechnung erstellen'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
