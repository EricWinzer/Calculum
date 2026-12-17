import type { Metadata } from 'next'
import Link from 'next/link'
import { AnmeldeFormular } from '@/features/konto/anmelde-formular'

export const metadata: Metadata = { title: 'Anmelden' }

export default function AnmeldenSeite() {
  return (
    <>
      <h1 className="text-[1.875rem] font-semibold">Anmelden</h1>
      <AnmeldeFormular />
      <p className="text-sm text-muted-foreground">
        Noch kein Konto?{' '}
        <Link href="/registrieren" className="text-primary underline underline-offset-4">
          Registrieren
        </Link>
      </p>
    </>
  )
}
