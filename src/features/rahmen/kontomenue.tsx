'use client'

import { useRef, useTransition } from 'react'
import { unstable_rethrow } from 'next/navigation'
import { ChevronsUpDownIcon, LogOutIcon } from 'lucide-react'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { abmelden } from '@/features/konto/konto.actions'
import { fehler } from '@/features/konto/konto.rules'
import { useDarstellung } from '@/lib/darstellung/darstellung'
import { wahlLesen } from '@/lib/darstellung/darstellung.rules'

const WAHLEN = [
  { wert: 'system', bezeichnung: 'System' },
  { wert: 'hell', bezeichnung: 'Hell' },
  { wert: 'dunkel', bezeichnung: 'Dunkel' },
]

// Kontomenü im Fuß der Seitenleiste: E-Mail, Darstellung, Abmelden.
export function Kontomenue({ email }: { email: string }) {
  const { wahl, waehlen } = useDarstellung()
  const [laeuft, starten] = useTransition()
  const aktiv = useRef(false) // gilt sofort, noch vor dem nächsten Rendern

  function abmeldenKlick() {
    if (aktiv.current) return // läuft schon: nichts zusätzlich (EC-7)
    aktiv.current = true
    starten(async () => {
      try {
        // Bei Erfolg leitet die Action zur Anmeldung weiter; zurück kommt nur ein Fehler.
        toast.error((await abmelden()).meldung)
      } catch (ursache) {
        unstable_rethrow(ursache)
        toast.error(fehler('dienst_nicht_erreichbar').meldung)
      } finally {
        aktiv.current = false // scheitert es, darf es erneut versucht werden
      }
    })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        title={email}
        className="flex w-full min-w-0 items-center gap-2 rounded-md px-2 py-2 text-left text-sm outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="min-w-0 flex-1 truncate">{email}</span>
        <ChevronsUpDownIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate" title={email}>
            {email}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Darstellung</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={wahl} onValueChange={(wert) => waehlen(wahlLesen(wert))}>
            {WAHLEN.map(({ wert, bezeichnung }) => (
              <DropdownMenuRadioItem key={wert} value={wert}>
                {bezeichnung}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={laeuft} onClick={abmeldenKlick}>
          <LogOutIcon aria-hidden />
          Abmelden
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
