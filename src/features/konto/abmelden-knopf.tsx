'use client'

import { useTransition } from 'react'
import { unstable_rethrow } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { abmelden } from './konto.actions'
import { fehler } from './konto.rules'

export function AbmeldenKnopf() {
  const [laeuft, starten] = useTransition()

  function klick() {
    starten(async () => {
      try {
        toast.error((await abmelden()).meldung)
      } catch (ursache) {
        unstable_rethrow(ursache)
        toast.error(fehler('dienst_nicht_erreichbar').meldung)
      }
    })
  }

  return (
    <Button variant="outline" size="lg" disabled={laeuft} onClick={klick}>
      Abmelden
    </Button>
  )
}
