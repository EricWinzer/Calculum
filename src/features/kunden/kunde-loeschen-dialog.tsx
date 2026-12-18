'use client'

import { useState, useTransition } from 'react'
import { unstable_rethrow, useRouter } from 'next/navigation'
import { Trash2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { kundeLoeschen } from './kunden.actions'

const DIENSTFEHLER = 'Der Dienst ist gerade nicht erreichbar. Bitte gleich erneut versuchen.'

// Löschen mit Rückfrage (AC-13). Hat der Kunde Rechnungen, bleibt der Dialog mit dem Grund offen
// und das Löschen ist gesperrt (AC-14); Bearbeiten bleibt davon unberührt.
export function KundeLoeschenDialog({ kundeId, name }: { kundeId: string; name: string }) {
  const router = useRouter()
  const [offen, setOffen] = useState(false)
  const [meldung, setMeldung] = useState<string | null>(null)
  const [gesperrt, setGesperrt] = useState(false)
  const [laeuft, starten] = useTransition()

  const aendereOffen = (neu: boolean) => {
    setOffen(neu)
    if (!neu) {
      setMeldung(null)
      setGesperrt(false)
    }
  }

  const bestaetigen = () => {
    setMeldung(null)
    starten(async () => {
      try {
        const ergebnis = await kundeLoeschen(kundeId)
        if (ergebnis.ok) {
          toast.success('Kunde gelöscht.')
          router.push('/kunden')
        } else {
          setMeldung(ergebnis.meldung)
          setGesperrt(ergebnis.code === 'rechnungen_vorhanden')
        }
      } catch (ursache) {
        // Bei abgelaufener Sitzung führt die Weiterleitung zur Anmeldung (EC-6).
        unstable_rethrow(ursache)
        setMeldung(DIENSTFEHLER)
      }
    })
  }

  // Langer Name ohne Leerzeichen (BUG-8): Das Raster des Fensters hat sonst eine Spalte mit der Breite des
  // längsten Worts und sprengt den Rahmen. Feste Spalten (minmax(0,1fr)) und Umbruch an jeder Stelle halten ihn drin.
  return (
    <AlertDialog open={offen} onOpenChange={aendereOffen}>
      <AlertDialogTrigger
        render={
          <Button type="button" variant="outline" className="text-destructive hover:text-destructive" />
        }
      >
        <Trash2Icon aria-hidden />
        Löschen
      </AlertDialogTrigger>
      <AlertDialogContent className="grid-cols-[minmax(0,1fr)]">
        <AlertDialogHeader className="grid-cols-[minmax(0,1fr)]">
          <AlertDialogTitle>Kunde löschen?</AlertDialogTitle>
          <AlertDialogDescription className="[overflow-wrap:anywhere] [word-break:break-word]">
            <span className="block">Kunde</span>
            <span className="block font-medium text-foreground" data-testid="kunde-name">
              {name}
            </span>
            <span className="block">und der Prüfverlauf dieses Kunden werden endgültig gelöscht.</span>
          </AlertDialogDescription>
        </AlertDialogHeader>
        {meldung && (
          <Alert variant="destructive" role="alert">
            <AlertDescription>{meldung}</AlertDescription>
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel>Abbrechen</AlertDialogCancel>
          <AlertDialogAction type="button" variant="destructive" onClick={bestaetigen} disabled={laeuft || gesperrt}>
            {laeuft ? 'Lösche …' : 'Löschen'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
