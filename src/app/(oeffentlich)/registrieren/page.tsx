import type { Metadata } from 'next'
import Link from 'next/link'
import { RegistrierFormular } from '@/features/konto/registrier-formular'

export const metadata: Metadata = { title: 'Registrieren' }

export default function RegistrierenSeite() {
  return (
    <>
      <h1 className="text-[1.875rem] font-semibold">Konto anlegen</h1>
      <RegistrierFormular />
      <p className="text-sm text-muted-foreground">
        Schon ein Konto?{' '}
        <Link href="/anmelden" className="text-primary underline underline-offset-4">
          Anmelden
        </Link>
      </p>
    </>
  )
}
